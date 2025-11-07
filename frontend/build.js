const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');
const outDir = path.join(__dirname, '../static');

fs.readdirSync(srcDir).forEach(file => {
    if (file.endsWith('.js')) {
        esbuild.build({
            entryPoints: [path.join(srcDir, file)],
            bundle: true,
            outfile: path.join(outDir, file),
        }).catch(() => process.exit(1));
    }
});
