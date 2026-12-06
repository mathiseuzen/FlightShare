# Export slides.pdf (+ copy), PNG per slide, and print transitions. PowerPoint must be closed.
$r = Split-Path -Parent $PSScriptRoot
if (Get-Process POWERPNT -ErrorAction SilentlyContinue) { throw "PowerPoint is open" }
$png = Join-Path $PSScriptRoot "png"; New-Item -ItemType Directory -Force $png | Out-Null
$app = New-Object -ComObject PowerPoint.Application
$p = $app.Presentations.Open("$r\slides.pptx", $true, $false, $false)
foreach ($s in $p.Slides) {
  $s.Export("$png\s$($s.SlideIndex).png", "PNG", 1600, 900)
  "slide $($s.SlideIndex) EntryEffect=$($s.SlideShowTransition.EntryEffect)"
}
$p.SaveAs("$r\slides.pdf", 32)
$p.Close(); $app.Quit()
Copy-Item "$r\slides.pdf" "$r\Team06_FinalProject_Presentation.pdf" -Force
