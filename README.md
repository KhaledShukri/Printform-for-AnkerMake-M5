# Printform for AnkerMake M5

**English** · [العربية](README.ar.md)

A free 3D design studio for the AnkerMake M5. You describe a part, pick a ready shape, or bring a photo or a file, check the model in 3D, and get a printable STL. The page is in English and Arabic.

**▶ Use it in the browser:** https://khaledshukri.github.io/Printform-for-AnkerMake-M5/
**⬇ Windows program:** [download the Setup from the latest release](https://github.com/KhaledShukri/Printform-for-AnkerMake-M5/releases/latest)

![The studio](docs/studio-en.png)

## What it does

| Option | What you get | Needs |
|---|---|---|
| Design from scratch | Stands for phones and tablets, boxes, trays, hooks, nameplates and more, with your sizes and colors | Browser only |
| Create from description | 123 shapes from a sentence in English or Arabic, such as `white ball diameter 4 cm` | Browser only |
| Engineering sketch | Draw a measured outline with holes and turn it into a solid | Browser only |
| AI design | Describe a part and an AI plans it | Free cloud service, or a local helper |
| Photo to 3D | A model from a photo of one object | Free cloud service, or your own NVIDIA / Apple Silicon computer |
| Import a model | Open STL, OBJ or GLB, set the real size, slice and preview | Browser; PrusaSlicer for slicing |

Models are exported as STL or color 3MF. Nothing is sent to a printer unless you press **Print** and then **Confirm**.

## Windows program

1. Download `Printform-for-AnkerMake-M5-Setup.exe` and run it. No administrator rights are needed. It adds a desktop and a Start menu shortcut.
2. Windows may show "Windows protected your PC" because the program is not signed. Press **More info**, then **Run anyway**, or check the file first against `SHA256SUMS.txt`.
3. Open **Printform for AnkerMake M5**. It starts on your computer and opens in your browser.
4. To slice and print from it, install [PrusaSlicer](https://www.prusa3d.com/page/prusaslicer_424/), then use **Install everything** inside the page for Wi-Fi printing.

## Guides

- [Beginner guide (PDF)](dist/beginner-guide-en.pdf) · [الدليل المبسّط](dist/beginner-guide-ar.pdf)
- [User guide with pictures (PDF)](dist/user-guide-en.pdf) · [دليل الاستخدام](dist/user-guide-ar.pdf)

## Please read

> [!WARNING]
> - **Printing straight from the program has never been tried on a real M5.** Always check the layer preview. You can download the STL and print it with eufyMake Studio instead.
> - macOS parts have not been tried on a real Mac.
> - The free AI and photo services share one small daily allowance between all visitors. When it is used up, try again later.
> - In the cloud options, your description or photo is sent to a public [Hugging Face](https://huggingface.co/) service only when you press Generate. The page keeps no accounts and no address log; it shows a total visit count, which stores one number only. GitHub and Hugging Face have their own logs.
> - Check fit, strength and sizes before you rely on a part.

This is an unofficial project, not affiliated with Anker, eufyMake or Prusa.

## Contact and help

Problems and ideas: [open an issue](https://github.com/KhaledShukri/Printform-for-AnkerMake-M5/issues), or use **Contact us** in the page. If you printed something with it, please tell us how it went.

## Build it yourself

Node.js 22, Python 3.12 and Inno Setup 6: `powershell -File build.ps1`. Web page only: `npm ci`, `npm test`, `npm run build`.

## Credits

Designed by **Khaled Shukri**. MIT [license](LICENSE).

Built with [three.js](https://threejs.org/) (MIT), [Manifold](https://github.com/elalish/manifold) (Apache-2.0), [Gradio client](https://github.com/gradio-app/gradio) (Apache-2.0), [PrusaSlicer](https://github.com/prusa3d/PrusaSlicer) and [ankerctl](https://github.com/Ankermgmt/ankermake-m5-protocol) (installed separately). Photo to 3D uses [TripoSR](https://github.com/VAST-AI-Research/TripoSR) (MIT) locally and [Hunyuan3D-2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) in the cloud; the Hunyuan license does not cover the EU, the UK or South Korea. The realistic library models were made with Hunyuan3D-2.1. Welcome photos by [Tayssir Kadamany](https://www.pexels.com/photo/view-of-kuwait-towers-from-beachside-37749465/) and [Frans van Heerden](https://www.pexels.com/photo/city-and-sea-during-day-3414922/) ([Pexels license](https://www.pexels.com/license/)).
