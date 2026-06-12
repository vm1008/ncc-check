$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$css = Get-Content "$dir\css\styles.css" -Raw -Encoding UTF8
$rules = Get-Content "$dir\js\ncc-rules.js" -Raw -Encoding UTF8
$app = Get-Content "$dir\js\app.js" -Raw -Encoding UTF8

$extraCss = @"

.error-box {
  padding: 2rem;
  max-width: 600px;
  margin: 2rem auto;
  background: #fee2e2;
  border: 1px solid #fca5a5;
  border-radius: 10px;
}
.error-box h2 { color: #b91c1c; margin-bottom: 0.5rem; }
"@

$html = @"
<!DOCTYPE html>
<html lang="en-AU">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NCC Home Designer</title>
  <style>
$css
$extraCss
  </style>
</head>
<body>
  <div id="app">
    <p style="padding: 2rem; text-align: center; color: #64748b;">Loading NCC Home Designer...</p>
  </div>
  <script>
$rules
  </script>
  <script>
try {
$app
} catch (err) {
  console.error(err);
  document.getElementById('app').innerHTML =
    '<div class="error-box"><h2>Failed to load</h2><p>' + (err.message || err) + '</p></div>';
}
  </script>
</body>
</html>
"@

$out = Join-Path $dir "index.html"
[System.IO.File]::WriteAllText($out, $html, [System.Text.UTF8Encoding]::new($false))
Write-Host "Built $out ($((Get-Item $out).Length) bytes)"
