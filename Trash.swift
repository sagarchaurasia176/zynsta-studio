import Foundation

// Use Finder's recoverable Trash, including on external volumes.
guard CommandLine.arguments.count == 2 else { exit(2) }
do {
    let target = URL(fileURLWithPath: CommandLine.arguments[1])
    try FileManager.default.trashItem(at: target, resultingItemURL: nil)
} catch {
    fputs(error.localizedDescription + "\n", stderr)
    exit(1)
}
