import fs from 'fs';
import path from 'path';

const versionType = process.argv[2] || 'patch';

// Leer package.json
const packagePath = path.join(process.cwd(), 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

// Obtener versión actual
const currentVersion = packageJson.version;
const [major, minor, patch] = currentVersion.split('.').map(Number);

// Calcular nueva versión
let newVersion;
switch (versionType) {
    case 'major':
        newVersion = `${major + 1}.0.0`;
        break;
    case 'minor':
        newVersion = `${major}.${minor + 1}.0`;
        break;
    case 'patch':
    default:
        newVersion = `${major}.${minor}.${patch + 1}`;
        break;
}

// Actualizar package.json
packageJson.version = newVersion;
fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + '\n');

console.log(`✅ Versión actualizada: ${currentVersion} → ${newVersion}`);
console.log(`📝 Recuerda actualizar CHANGELOG.md con los cambios`);
console.log(`🏷️  Para crear tag: git tag v${newVersion} && git push origin v${newVersion}`);