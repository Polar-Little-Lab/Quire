import AppKit
let source = NSImage(contentsOfFile:"mac/Quire.svg")!
for size in [16,32,128,256,512] {
    for scale in 1...2 {
        let pixels = size * scale
        let bitmap = NSBitmapImageRep(bitmapDataPlanes:nil, pixelsWide:pixels, pixelsHigh:pixels, bitsPerSample:8, samplesPerPixel:4, hasAlpha:true, isPlanar:false, colorSpaceName:.deviceRGB, bytesPerRow:0,bitsPerPixel:0)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep:bitmap)
        source.draw(in:NSRect(x:0,y:0,width:pixels,height:pixels), from:.zero, operation:.copy, fraction:1)
        NSGraphicsContext.restoreGraphicsState()
        let suffix = scale == 2 ? "@2x" : ""
        let file = "build/Quire.iconset/icon_\(size)x\(size)\(suffix).png"
        try bitmap.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:file))
    }
}
