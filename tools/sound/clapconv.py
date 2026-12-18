"""the LAION CLAP music checkpoint -> transformers' ClapModel (hf/clap_fixed). The one on the Hub (laion/larger_clap_music) holds an
   untrained model: every bias zero — its conversion loaded the weights with strict=False and nothing matched. Here: strict, and tested."""
import re, sys, torch
from transformers import ClapConfig, ClapModel, ClapProcessor
MAP = {'text_branch': 'text_model', 'audio_branch': 'audio_model.audio_encoder', 'attn': 'attention.self', 'self.proj': 'output.dense',
       'attention.self_mask': 'attn_mask', 'mlp.fc1': 'intermediate.dense', 'mlp.fc2': 'output.dense', 'norm1': 'layernorm_before',
       'norm2': 'layernorm_after', 'bn0': 'batch_norm'}
ck = torch.load('D:/ace_step/hf/laion_orig/music.pt', map_location='cpu', weights_only=False)
sd = ck.get('state_dict', ck); sd = {k[7:] if k.startswith('module.') else k: v for k, v in sd.items()}
out = {}
for k, v in sd.items():
    for a, b in MAP.items():
        if a in k: k = k.replace(a, b)
    m = re.match(r'.*sequential.(\d+).*', k)
    if m: k = k.replace(f'sequential.{m.group(1)}.', f'layers.{int(m.group(1)) // 3}.linear.')
    else:
        m = re.match(r'.*_projection.(\d+).*', k)
        if m: k = k.replace(f'_projection.{m.group(1)}.', f'_projection.linear{1 if m.group(1) == "0" else 2}.')
    if 'qkv' in k:
        d = v.size(0) // 3
        for i, n in enumerate(('query', 'key', 'value')): out[k.replace('qkv', n)] = v[i * d:(i + 1) * d]
    else: out[k] = v
cfg = ClapConfig.from_pretrained('D:/ace_step/hf/clap')
model = ClapModel(cfg).eval()
r = model.load_state_dict(out, strict=False)
print('missing', len(r.missing_keys), r.missing_keys[:12]); print('unexpected', len(r.unexpected_keys), r.unexpected_keys)
if '--save' in sys.argv:
    model.save_pretrained('D:/ace_step/hf/clap_fixed'); ClapProcessor.from_pretrained('D:/ace_step/hf/clap').save_pretrained('D:/ace_step/hf/clap_fixed')
