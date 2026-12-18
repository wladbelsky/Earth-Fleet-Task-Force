"""keeps a model in memory: reads lists out of D:/ace_step/queue/<model>/*.json, oldest first -> gen/<name>_<seed>.flac; serve.py <model>. A job may carry any field of GenerationParams in "x"."""
import json, os, sys, time, shutil, glob
A = 'D:/ace_step/app'; os.environ['HF_HOME'] = 'D:/ace_step/hf_cache'; os.environ['HF_HUB_OFFLINE'] = '1'
sys.path.insert(0, A); os.chdir(A); model = sys.argv[1]
from acestep.handler import AceStepHandler
from acestep.inference import GenerationParams, GenerationConfig, generate_music
dit = AceStepHandler(); t = time.time(); print(dit.initialize_service(project_root=A, config_path=model, device='cuda', offload_to_cpu='xl' in model, prefer_source='huggingface'))
print('READY', round(time.time() - t), 's', flush=True); Q = 'D:/ace_step/queue/' + model; os.makedirs(Q, exist_ok=True); L = open('D:/ace_step/gen/' + model + '.log', 'a')
while not os.path.exists(Q + '/stop'):
    for f in sorted(glob.glob(Q + '/*.json')):
        for j in json.load(open(f, encoding='utf-8')):
            for seed in j.get('seeds', [1]):
                t = time.time()
                try:
                    p = GenerationParams(**{**dict(caption=j['caption'], lyrics=j.get('lyrics', '[Instrumental]'), instrumental=True, bpm=j.get('bpm'), keyscale=j.get('key', ''), timesignature=j.get('time', '4'), duration=j['dur'], inference_steps=j.get('steps', 8 if 'turbo' in model else 50), shift=j.get('shift', 3.0), seed=seed, thinking=False, use_cot_caption=False, vocal_language='unknown'), **j.get('x', {})})
                    r = generate_music(dit, None, p, GenerationConfig(batch_size=1, use_random_seed=False, seeds=[seed], audio_format='flac'), save_dir='D:/ace_step/gen/tmp')
                    if r.success: shutil.move(r.audios[0]['path'], f"D:/ace_step/gen/{j['name']}_{seed}.flac")
                    m = 'OK' if r.success else 'FAILED ' + str(r.error)
                except Exception as e: m = 'FAILED ' + repr(e)
                print(m, j['name'], seed, round(time.time() - t, 1), file=L, flush=True)
        os.replace(f, f + '.done'); print('LIST', os.path.basename(f), file=L, flush=True)
    time.sleep(1)
