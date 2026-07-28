// electron-builder's own icon-embedding step needs a tool bundled in its
// "winCodeSign" download, which fails to extract on this machine (needs
// Windows Developer Mode or admin rights to create the symlinks inside that
// archive — see win.signAndEditExecutable:false in package.json). rcedit is
// a small standalone package (no separate download, ships its own binary)
// that does the one specific thing we need — stamp the icon onto the
// already-packaged .exe — without touching any of that.
const { rcedit } = require('rcedit');
const path = require('path');

exports.default = async function afterPack(context) {
  // rcedit only knows how to stamp icons onto .exe files — mac builds
  // package the icon into the .app bundle during packaging itself, so
  // there's nothing for this step to do there.
  if (context.electronPlatformName !== 'win32') return;

  const exePath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  await rcedit(exePath, {
    icon: path.join(__dirname, 'build', 'icon.ico')
  });
};
