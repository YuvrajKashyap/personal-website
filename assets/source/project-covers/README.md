# Project card covers

The Blender scenes behind ten of the covers in `public/media/project-previews/`. `scenes.py` holds one function per cover, `kit.py` the shared materials, lights and camera, and `finish.py` adds the glow and writes the 1280 by 800 WebP files.

```bash
blender -b -P scenes.py -- atlas,jarvis --draft   # quick look, in out/
blender -b -P scenes.py -- atlas,jarvis           # full quality, in out/
python finish.py                                  # needs numpy and Pillow
```

Made with Blender 5.0 on an NVIDIA card, with Windows fonts. The `aws` scene opens the model from the AWS Hack26 repository, so set `AWS_HACK26_REPO` to that checkout. The four WebP files here are captures of the two published Studio designs, shown on the screens in the `studio` scene.
