"""Keep instance keys in the platform volume, outside agent workspaces."""
import base64
import json
import os
from pathlib import Path
import secrets
import sys
import tempfile


def instance_keys(path):
    if not path.exists():
        def aes_key():
            return base64.b64encode(secrets.token_bytes(32)).decode('ascii')

        keys = {
            'AGENTFLOW_SESSION_SECRET': secrets.token_hex(32),
            'AGENTFLOW_PROJECT_CREDENTIAL_KEY': aes_key(),
            'AGENTFLOW_CREDENTIAL_KEYS': 'k1:' + aes_key(),
        }
        with tempfile.NamedTemporaryFile(dir=path.parent, mode='w') as tmp:
            json.dump(keys, tmp)
            tmp.flush()
            os.fsync(tmp.fileno())
            try:
                os.link(tmp.name, path)
            except FileExistsError:
                pass  # A concurrent startup already published the complete key set.
    saved = json.loads(path.read_text())
    return {key: saved[key] for key in (
        'AGENTFLOW_SESSION_SECRET', 'AGENTFLOW_PROJECT_CREDENTIAL_KEY', 'AGENTFLOW_CREDENTIAL_KEYS'
    )}


if __name__ == '__main__':
    # Official release images embed their Git tag, including the leading v.
    version = os.environ.get('LOOPFORGE_RELEASE_VERSION', '').removeprefix('v')
    if not version:
        sys.exit('Missing LOOPFORGE_RELEASE_VERSION. Use the official LoopForge release image.')
    os.environ['AGENTFLOW_ISOLATED_IMAGE'] = f'ghcr.io/tencent/loopforge:{version}'
    os.environ.update(instance_keys(Path('/data/instance-keys.json')))
    Path(os.environ['HOME']).mkdir(parents=True, exist_ok=True)
    (Path(os.environ['HOME']).parent / 'workspaces').mkdir(parents=True, exist_ok=True)
    os.execv('/app/bin/agentflow', ['agentflow', *sys.argv[1:]])
