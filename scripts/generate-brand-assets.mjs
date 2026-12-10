/**
 * 站点品牌资产生成器：favicon.svg + icon-192/512.png + og-image.png + manifest 主题色
 *
 * 用法（独立运行，对已有站点补配品牌资产）：
 *   node scripts/generate-brand-assets.mjs --dir <站点根目录> --name "站名" [--color "#2563EB"] [--description "副标题"]
 *
 * 也可被 new-site.mjs 导入使用（generateBrandAssets）
 *
 * 设计：字母标识（首字母 + 品牌色圆角方块）；og-image 为深色编辑风格（左侧色条 + 站名 + 副标题）
 * PNG 由 PowerShell System.Drawing 渲染（Windows 环境；失败时保留模板默认图标，仅 SVG 生效）
 */

import { writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import os from 'node:os';

// ---------- 参数 ----------
const argv = process.argv.slice(2);
const args = {};
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--dir') args.dir = argv[++i];
  else if (argv[i] === '--name') args.name = argv[++i];
  else if (argv[i] === '--color') args.color = argv[++i];
  else if (argv[i] === '--description') args.description = argv[++i];
}

const DEFAULT_COLOR = '#2563EB';

export function normalizeColor(color) {
  const c = (color || DEFAULT_COLOR).trim();
  return /^#[0-9a-fA-F]{6}$/.test(c) ? c : DEFAULT_COLOR;
}

// ---------- favicon.svg ----------
function buildFaviconSvg(name, color) {
  const initial = (name.trim().charAt(0) || 'S').toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${color}"/>
  <text x="32" y="33" font-family="'Segoe UI',Arial,sans-serif" font-size="34" font-weight="700" fill="#ffffff" text-anchor="middle" dominant-baseline="central">${initial}</text>
</svg>
`;
}

// ---------- PNG 渲染（PowerShell System.Drawing）----------
const PS_SCRIPT = `
param(
  [string]$Dir,
  [string]$Initial,
  [string]$Color,
  [string]$Name,
  [string]$Tagline
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

function New-Color([string]$Hex) {
  $h = $Hex.TrimStart('#')
  return [System.Drawing.Color]::FromArgb(
    [Convert]::ToInt32($h.Substring(0,2),16),
    [Convert]::ToInt32($h.Substring(2,2),16),
    [Convert]::ToInt32($h.Substring(4,2),16)
  )
}
$brand = New-Color $Color
$brandBrush = New-Object System.Drawing.SolidBrush($brand)
$white = [System.Drawing.Brushes]::White

function Save-Icon([int]$Size) {
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  # rounded square
  $r = [int]($Size * 0.22)
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddArc(0, 0, 2*$r, 2*$r, 180, 90)
  $path.AddArc($Size - 2*$r, 0, 2*$r, 2*$r, 270, 90)
  $path.AddArc($Size - 2*$r, $Size - 2*$r, 2*$r, 2*$r, 0, 90)
  $path.AddArc(0, $Size - 2*$r, 2*$r, 2*$r, 90, 90)
  $path.CloseFigure()
  $g.FillPath($brandBrush, $path)
  # centered initial
  $fontSize = [float]($Size * 0.5)
  $font = New-Object System.Drawing.Font('Segoe UI', $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $rect = New-Object System.Drawing.RectangleF(0, ([float]($Size*0.02)), $Size, $Size)
  $g.DrawString($Initial, $font, $white, $rect, $sf)
  $g.Dispose()
  $out = Join-Path $Dir ("icon-$Size.png")
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Output "saved $out"
}

function Save-Og([string]$Title, [string]$Sub) {
  $W = 1200; $H = 630
  $bmp = New-Object System.Drawing.Bitmap($W, $H)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  # dark background
  $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(15,23,42))
  $g.FillRectangle($bgBrush, 0, 0, $W, $H)
  # brand color side bar
  $g.FillRectangle($brandBrush, 0, 0, 16, $H)
  # letter mark (top-left)
  $mark = 88
  $g.FillRectangle($brandBrush, 96, 116, $mark, $mark)
  $fMark = New-Object System.Drawing.Font('Segoe UI', [float]46, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $sfC = New-Object System.Drawing.StringFormat
  $sfC.Alignment = [System.Drawing.StringAlignment]::Center
  $sfC.LineAlignment = [System.Drawing.StringAlignment]::Center
  $g.DrawString($Initial, $fMark, $white, (New-Object System.Drawing.RectangleF(96, 118, $mark, $mark)), $sfC)
  # site title (auto shrink to fit)
  $size = 84
  $fTitle = New-Object System.Drawing.Font('Segoe UI', [float]$size, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  while ($g.MeasureString($Title, $fTitle).Width -gt ($W - 320) -and $size -gt 40) {
    $size -= 6
    $fTitle.Dispose()
    $fTitle = New-Object System.Drawing.Font('Segoe UI', [float]$size, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  }
  $sfL = New-Object System.Drawing.StringFormat
  $sfL.Alignment = [System.Drawing.StringAlignment]::Near
  $sfL.LineAlignment = [System.Drawing.StringAlignment]::Near
  $rectTitle = New-Object System.Drawing.RectangleF(200, 128, ($W - 320), 96)
  $g.DrawString($Title, $fTitle, $white, $rectTitle, $sfL)
  # tagline
  $fSub = New-Object System.Drawing.Font('Segoe UI', [float]30, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
  $subBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(148,163,184))
  $rectSub = New-Object System.Drawing.RectangleF(200, 248, ($W - 320), 56)
  $g.DrawString($Sub, $fSub, $subBrush, $rectSub, $sfL)
  # bottom rule
  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(51,65,85), 1)
  $g.DrawLine($pen, 200, 500, ($W - 120), 500)
  $g.Dispose()
  $out = Join-Path $Dir "og-image.png"
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Output "saved $out"
}

Save-Icon 192
Save-Icon 512
Save-Og $Name $Tagline
`;

async function renderPngs(publicDir, initial, color, name, tagline) {
  const psFile = path.join(os.tmpdir(), `brand-assets-${Date.now()}.ps1`);
  // UTF-8 BOM：PowerShell 5 无 BOM 时按 ANSI/GBK 解析会破坏语句（中文注释吞换行）
  await writeFile(psFile, '\ufeff' + PS_SCRIPT, 'utf8');
  try {
    const output = execFileSync('powershell.exe', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psFile,
      '-Dir', publicDir,
      '-Initial', initial,
      '-Color', color,
      '-Name', name,
      '-Tagline', tagline || 'Reviews & Buying Guides',
    ], { encoding: 'utf8', timeout: 60000 });
    console.log(output.trim());
    return true;
  } catch (e) {
    console.warn(`⚠️ PNG 渲染失败（PowerShell System.Drawing 不可用）：${e.message.split('\n')[0]}`);
    console.warn('   已保留模板默认 PNG 图标，favicon.svg 仍已更新');
    return false;
  } finally {
    try { await writeFile(psFile, ''); } catch {}
  }
}

// ---------- 主入口 ----------
export async function generateBrandAssets({ dir, name, color, description }) {
  const publicDir = path.join(dir, 'public');
  const brandColor = normalizeColor(color);
  const initial = (name.trim().charAt(0) || 'S').toUpperCase();
  const tagline = (description || 'Reviews & Buying Guides').slice(0, 60);

  // 1. favicon.svg（字母标识）
  await writeFile(path.join(publicDir, 'favicon.svg'), buildFaviconSvg(name, brandColor), 'utf8');
  console.log(`✓ favicon.svg（${initial} · ${brandColor}）`);

  // 2. PNG 图标 + og-image
  await renderPngs(publicDir, initial, brandColor, name, tagline);

  // 3. manifest 主题色同步
  try {
    const manifestPath = path.join(publicDir, 'manifest.json');
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    manifest.theme_color = brandColor;
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    console.log(`✓ manifest theme_color → ${brandColor}`);
  } catch {
    console.warn('⚠️ manifest.json 更新跳过（不存在或解析失败）');
  }
}

// CLI 直接运行
if (args.dir && args.name) {
  await generateBrandAssets({ dir: path.resolve(args.dir), name: args.name, color: args.color, description: args.description });
  console.log('🎉 品牌资产完成（favicon / icons / og-image / manifest）');
} else if (process.argv[1] && process.argv[1].endsWith('generate-brand-assets.mjs')) {
  console.log('用法: node scripts/generate-brand-assets.mjs --dir <站点根目录> --name "站名" [--color "#2563EB"] [--description "副标题"]');
}
