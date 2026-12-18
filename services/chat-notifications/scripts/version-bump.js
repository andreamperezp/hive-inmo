#!/usr/bin/env node

/**
 * Script para incrementar versión del microservicio
 * Uso: node scripts/version-bump.js [patch|minor|major]
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const versionType = process.argv[2] || 'patch';
const validTypes = ['patch', 'minor', 'major'];

if (!validTypes.includes(versionType)) {
    console.error('❌ Tipo de versión inválido. Usa: patch, minor, major');
    process.exit(1);
}

console.log(`🚀 Incrementando versión ${versionType} del microservicio...`);

// Verificar que CHANGELOG.md fue actualizado
const changelogPath = path.resolve('./CHANGELOG.md');
if (!fs.existsSync(changelogPath)) {
    console.error('❌ CHANGELOG.md no encontrado. Crear archivo primero.');
    process.exit(1);
}

const changelogContent = fs.readFileSync(changelogPath, 'utf8');
if (!changelogContent.includes('[Unreleased]')) {
    console.error('❌ CHANGELOG.md debe tener sección [Unreleased] con cambios.');
    process.exit(1);
}

console.log('✅ CHANGELOG.md verificado');

try {
    const packagePath = path.resolve('./package.json');
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    const currentVersion = packageJson.version;
    const [major, minor, patch] = currentVersion.split('.').map(Number);
    
    let newVersion;
    switch (versionType) {
        case 'major':
            newVersion = `${major + 1}.0.0`;
            break;
        case 'minor':
            newVersion = `${major}.${minor + 1}.0`;
            break;
        case 'patch':
            newVersion = `${major}.${minor}.${patch + 1}`;
            break;
    }
    
    packageJson.version = newVersion;
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + '\n');
    
    console.log(`✅ Microservicio: ${currentVersion} → ${newVersion}`);
    
    // Crear tag de git (opcional)
    if (process.argv.includes('--tag')) {
        execSync(`git add .`);
        execSync(`git commit -m "chore(microservice): bump version to ${newVersion}"`);
        execSync(`git tag -a microservice-v${newVersion} -m "Microservice Version ${newVersion}"`);
        console.log(`🏷️  Tag microservice-v${newVersion} creado`);
    }
    
} catch (error) {
    console.error('❌ Error actualizando versión:', error.message);
    process.exit(1);
}

console.log('✨ Versionado completado');