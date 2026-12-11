param(
    [string]$Sdk = (Join-Path $env:USERPROFILE 'AppData/Local/Android/Sdk'),
    [string]$Jdk = 'C:/Program Files/Android/Android Studio/jbr',
    [string]$Platform = 'android-36.1',
    [string]$BuildTools = '36.0.0',
    [switch]$Replace
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$buildRoot = Join-Path $root 'build/android'
$outputDirectory = Join-Path $buildRoot 'releases'
$outputApk = Join-Path $outputDirectory 'The-Fallen-Angel-Android.apk'
if ((Test-Path -LiteralPath $outputApk) -and -not $Replace) {
    throw 'The APK already exists. Use -Replace to rebuild it.'
}

$sdkTools = Join-Path $Sdk "build-tools/$BuildTools"
$androidJar = Join-Path $Sdk "platforms/$Platform/android.jar"
$java = Join-Path $Jdk 'bin/java.exe'
$javac = Join-Path $Jdk 'bin/javac.exe'
$keytool = Join-Path $Jdk 'bin/keytool.exe'
$aapt = Join-Path $sdkTools 'aapt2.exe'
$align = Join-Path $sdkTools 'zipalign.exe'
$signer = Join-Path $sdkTools 'lib/apksigner.jar'
$dexer = Join-Path $sdkTools 'lib/d8.jar'
foreach ($file in @($androidJar, $java, $javac, $keytool, $aapt, $align, $signer, $dexer)) {
    if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing build tool: $file" }
}

function Invoke-BuildTool([string]$Path, [string[]]$ToolArguments) {
    & $Path @ToolArguments
    if ($LASTEXITCODE -ne 0) { throw "$Path exited with code $LASTEXITCODE." }
}

$stagingRoot = Join-Path $buildRoot 'staging'
$work = Join-Path $stagingRoot ([guid]::NewGuid().ToString('N'))
$resources = Join-Path $work 'res/drawable'
$classes = Join-Path $work 'classes'
$unsigned = Join-Path $work 'unsigned.apk'
$aligned = Join-Path $work 'aligned.apk'
$signed = Join-Path $work 'signed.apk'
$gradleDebugKey = Join-Path $env:USERPROFILE '.android/debug.keystore'
$keystore = if (Test-Path -LiteralPath $gradleDebugKey -PathType Leaf) { $gradleDebugKey } else { Join-Path $buildRoot 'debug.keystore' }

try {
    New-Item -ItemType Directory -Path $resources, $classes, $outputDirectory -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $root 'assets/art/icons/favicon-zhuyang-heyun.png') -Destination (Join-Path $resources 'game_icon.png')
    $compiledResources = Join-Path $work 'resources.zip'
    Invoke-BuildTool $aapt @('compile', '--dir', (Join-Path $work 'res'), '-o', $compiledResources)
    Invoke-BuildTool $aapt @('link', '-I', $androidJar, '--manifest', (Join-Path $PSScriptRoot 'AndroidManifest.xml'), '-o', $unsigned, $compiledResources)
    Invoke-BuildTool $javac @('--release', '8', '-encoding', 'UTF-8', '-classpath', $androidJar, '-d', $classes, (Join-Path $PSScriptRoot 'GameActivity.java'))
    $classFiles = @(Get-ChildItem -LiteralPath $classes -Recurse -Filter '*.class' -File | Select-Object -ExpandProperty FullName)
    Invoke-BuildTool $java (@('-cp', $dexer, 'com.android.tools.r8.D8', '--min-api', '26', '--lib', $androidJar, '--output', $work) + $classFiles)

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $package = [IO.Compression.ZipFile]::Open($unsigned, [IO.Compression.ZipArchiveMode]::Update)
    try {
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($package, (Join-Path $work 'classes.dex'), 'classes.dex') | Out-Null
        $webFiles = @(
            Get-Item -LiteralPath (Join-Path $root 'index.html'), (Join-Path $root 'LICENSE'), (Join-Path $root 'ASSET_LICENSES.md')
            foreach ($path in @('assets', 'data', 'src', 'styles', 'maps')) {
                Get-ChildItem -LiteralPath (Join-Path $root $path) -File -Recurse
            }
            Get-ChildItem -LiteralPath (Join-Path $root 'tools') -File | Where-Object Extension -in '.html', '.js'
            Get-ChildItem -LiteralPath (Join-Path $root 'docs') -File -Filter '*.md' -Recurse
        )
        foreach ($file in $webFiles) {
            $webPath = $file.FullName.Substring($root.Length + 1).Replace('\', '/')
            # These Base64 wrappers are only read when the desktop page is opened with file://.
            if ($webPath -match '/(?:file-frames|file-atlas-\d+)\.js$' -or
                $webPath -match '^assets/art/ch/topdown/heyun/(?:combat64|spear64)/[^/]+-\d+\.js$') { continue }
            $compression = if ($file.Extension -in '.webp', '.png', '.jpg', '.gif', '.mp4', '.woff2') {
                [IO.Compression.CompressionLevel]::NoCompression
            } else { [IO.Compression.CompressionLevel]::Optimal }
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($package, $file.FullName, "assets/web/$webPath", $compression) | Out-Null
        }
    } finally { $package.Dispose() }

    if (!(Test-Path -LiteralPath $keystore -PathType Leaf)) {
        Invoke-BuildTool $keytool @('-genkeypair', '-keystore', $keystore, '-storepass', 'android',
            '-keypass', 'android', '-alias', 'androiddebugkey', '-keyalg', 'RSA', '-keysize', '2048',
            '-validity', '10000', '-dname', 'CN=Android Debug,O=Android,C=US')
    }
    Invoke-BuildTool $align @('-f', '4', $unsigned, $aligned)
    Invoke-BuildTool $java @('-jar', $signer, 'sign', '--ks', $keystore, '--ks-key-alias', 'androiddebugkey',
        '--ks-pass', 'pass:android', '--key-pass', 'pass:android', '--out', $signed, $aligned)
    Invoke-BuildTool $java @('-jar', $signer, 'verify', '--verbose', $signed)
    Invoke-BuildTool $align @('-c', '4', $signed)
    Move-Item -LiteralPath $signed -Destination $outputApk -Force
    Get-Item -LiteralPath $outputApk
} finally {
    if (Test-Path -LiteralPath $work -PathType Container) {
        $actual = (Get-Item -LiteralPath $work).FullName
        if ((Split-Path -Parent $actual) -eq (Get-Item -LiteralPath $stagingRoot).FullName) {
            Remove-Item -LiteralPath $actual -Recurse -Force
        }
    }
}
