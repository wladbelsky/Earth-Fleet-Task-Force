"""ACE-Step 1.5: the tracks of a .json list -> D:/ace_step/gen/<name>_<seed>.flac
   python_embeded/python.exe D:/ace_step/gen.py <list.json> [lm]"""
import json, os, sys, time, shutil
A = 'D:/ace_step/app'
os.environ['HF_HOME'] = 'D:/ace_step/hf_cache'; os.environ['HF_HUB_OFFLINE'] = '1'
sys.path.insert(0, A); os.chdir(A)
import torch
from acestep.handler import AceStepHandler
from acestep.inference import GenerationParams, GenerationConfig, generate_music
jobs = json.load(open(sys.argv[1], encoding='utf-8')); lm = None
model = next((a for a in sys.argv[2:] if a.startswith('acestep-v15')), 'acestep-v15-turbo')
dit = AceStepHandler(); t = time.time()
print(dit.initialize_service(project_root=A, config_path=model, device='cuda', offload_to_cpu='lm' in sys.argv or 'xl' in model, prefer_source='huggingface'))
if 'lm' in sys.argv:
    from acestep.llm_inference import LLMHandler
    lm = LLMHandler(); print(lm.initialize(checkpoint_dir=A + '/checkpoints', lm_model_path='acestep-5Hz-lm-1.7B', backend='pt', device='cuda', offload_to_cpu=True))
print('loaded', round(time.time() - t, 1), 's', round(torch.cuda.max_memory_allocated() / 1e9, 1), 'GB')
for j in jobs:
    for seed in j.get('seeds', [1]):
        t = time.time()
        p = GenerationParams(caption=j['caption'], lyrics=j.get('lyrics', '[Instrumental]'), instrumental=True, bpm=j.get('bpm'), keyscale=j.get('key', ''), timesignature=j.get('time', '4'),
                             duration=j['dur'], inference_steps=j.get('steps', 8 if 'turbo' in model else 50), shift=j.get('shift', 3.0), seed=seed, thinking=lm is not None, use_cot_caption=False, vocal_language='unknown')
        r = generate_music(dit, lm, p, GenerationConfig(batch_size=1, use_random_seed=False, seeds=[seed], audio_format='flac'), save_dir='D:/ace_step/gen/tmp')
        if not r.success: print('FAILED', j['name'], r.error); continue
        out = f"D:/ace_step/gen/{j['name']}_{seed}.flac"; shutil.move(r.audios[0]['path'], out)
        print('OK', out, round(time.time() - t, 1), 's', flush=True)
