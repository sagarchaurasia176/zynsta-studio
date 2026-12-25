import Foundation
import Vision
import AVFoundation

let asset = AVURLAsset(url:URL(fileURLWithPath: CommandLine.arguments[1]))
if CommandLine.arguments[1].hasSuffix(".png") {
    let req=VNDetectFaceRectanglesRequest()
    try VNImageRequestHandler(url:asset.url, options:[:]).perform([req])
    print(req.results?.map{$0.boundingBox} ?? [])
    exit(0)
}
let frames = AVAssetImageGenerator(asset:asset)
frames.maximumSize = CGSize(width:720,height:720)
frames.appliesPreferredTrackTransform = true
frames.requestedTimeToleranceBefore = CMTime(value:1,timescale:8)
frames.requestedTimeToleranceAfter = frames.requestedTimeToleranceBefore
var points = [[Double]]()
for t in stride(from:0.0,to:Double(CommandLine.arguments[2])!,by:0.5) {
    autoreleasepool {
        guard let image = try? frames.copyCGImage(at:CMTime(seconds:t,preferredTimescale:600),actualTime:nil) else {return}
        let req = VNDetectFaceRectanglesRequest()
        do {try VNImageRequestHandler(cgImage:image,options:[:]).perform([req])}
        catch {fputs("Vision unavailable\n",stderr);exit(2)}
        let faces = (req.results ?? []).filter{$0.confidence > 0.55}
        guard faces.count == 1,let box=faces.first?.boundingBox else {return}
        points.append([t,box.midX,1-box.midY,box.width,box.height,Double(image.width)/Double(image.height)])
    }
}
FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject:points))
