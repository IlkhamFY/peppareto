#!/usr/bin/env python
import urllib.request, json, os

# Check space status
req = urllib.request.Request('https://huggingface.co/api/spaces/ilkhamfy/admet-ai-api')
resp = urllib.request.urlopen(req, timeout=15)
data = json.loads(resp.read())
stage = data.get('runtime', {}).get('stage', 'unknown')
print(f'Space stage: {stage}')

# Try to find HF token
hf_token = os.environ.get('HF_TOKEN', '')
if not hf_token:
    env_path = os.path.join(os.path.expanduser('~'), '.openclaw', 'workspace', '.env')
    if os.path.exists(env_path):
        for line in open(env_path):
            line = line.strip()
            if line.startswith('HF_TOKEN=') or line.startswith('HUGGINGFACE_TOKEN='):
                hf_token = line.split('=', 1)[1].strip().strip('"').strip("'")
                print(f'Found token: {hf_token[:8]}...')
                break

if hf_token and stage != 'RUNNING':
    req = urllib.request.Request(
        'https://huggingface.co/api/spaces/ilkhamfy/admet-ai-api/restart',
        method='POST',
        headers={'Authorization': f'Bearer {hf_token}'}
    )
    try:
        resp = urllib.request.urlopen(req, timeout=15)
        print(f'Restart: {resp.status}')
    except Exception as e:
        print(f'Restart error: {e}')
elif not hf_token:
    print('No HF_TOKEN found. Visit https://huggingface.co/spaces/ilkhamfy/admet-ai-api to wake manually.')
else:
    print('Space is already running')

# Wait and test
import time
for i in range(6):
    time.sleep(10)
    try:
        data = json.dumps({'smiles': ['CCO', 'c1ccccc1']}).encode()
        req = urllib.request.Request(
            'https://ilkhamfy-admet-ai-api.hf.space/predict',
            data=data,
            headers={'Content-Type': 'application/json'}
        )
        resp = urllib.request.urlopen(req, timeout=30)
        result = json.loads(resp.read())
        print(f'API OK! Keys: {list(result.keys())[:5]}')
        print(f'First molecule predictions: {len(result.get("predictions", [{}])[0])} endpoints')
        break
    except Exception as e:
        print(f'Attempt {i+1}/6: {e}')
else:
    print('Space did not wake up in 60s')
