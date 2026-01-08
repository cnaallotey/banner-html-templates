import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const stylesDir = path.join(__dirname, 'src', 'styles');
const outputDir = path.join(__dirname, 'generated_banners');
const templatePath = path.join(__dirname, 'index.html');

if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

// 1. Read Base CSS
const baseCssPath = path.join(stylesDir, 'base.css');
let baseCss = '';
if (fs.existsSync(baseCssPath)) {
    baseCss = fs.readFileSync(baseCssPath, 'utf8');
} else {
    console.warn('Warning: base.css not found');
}

// 2. Read and Concatenate Affiliate CSS
let affiliateCss = '';
const affiliateFiles = fs.readdirSync(stylesDir).filter(file => file.startsWith('bb-affiliate') && file.endsWith('.css'));
affiliateFiles.forEach(file => {
    const content = fs.readFileSync(path.join(stylesDir, file), 'utf8');
    affiliateCss += `\n/* ${file} */\n${content}`;
});

// 3. Read Template HTML
let templateHtml = fs.readFileSync(templatePath, 'utf8');

// 4. Process Campaign Styles
const campaignFiles = fs.readdirSync(stylesDir).filter(file => file.startsWith('bb-campaign') && file.endsWith('.css'));

console.log(`Found ${campaignFiles.length} campaign styles.`);

campaignFiles.forEach(campaignFile => {
    const campaignName = path.basename(campaignFile, '.css');
    // Assuming the class name mirrors the filename without extension
    const campaignClass = campaignName;

    const campaignCssPath = path.join(stylesDir, campaignFile);
    const campaignCss = fs.readFileSync(campaignCssPath, 'utf8');

    // Combine all CSS
    const combinedCss = `
        /* Base CSS */
        ${baseCss}
        
        /* Affiliate CSS */
        ${affiliateCss}
        
        /* Campaign CSS: ${campaignName} */
        ${campaignCss}
    `;

    // Inject CSS
    // Replace content inside <style> tags
    let newHtml = templateHtml.replace(/<style>([\s\S]*?)<\/style>/, `<style>\n${combinedCss}\n</style>`);

    // Inject Class Name into JS
    // Looking for: classes: ["bb-campaign-vs-winter24"],
    const classRegex = /classes:\s*\[\s*["']([^"']+)["']\s*\]/;
    if (classRegex.test(newHtml)) {
        newHtml = newHtml.replace(classRegex, `classes: ["${campaignClass}"]`);
    } else {
        console.warn(`Could not find classes array in ${campaignFile} generation`);
    }

    const outputFilename = `index-${campaignName}.html`;
    fs.writeFileSync(path.join(outputDir, outputFilename), newHtml);
});

console.log('Done.');
