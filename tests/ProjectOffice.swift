import Foundation
struct Problem:Error {let message:String;init(_ message:String){self.message=message}}
@main struct TestOffice {
    static func main() throws {
        for path in CommandLine.arguments.dropFirst(){
            let url=URL(fileURLWithPath:path)
            let src=try Data(contentsOf:url),bad=url.lastPathComponent.hasPrefix("reject")
            do{
                let lines=try ProjectWord.read(src)
                precondition(!bad)
                let bytes=try JSONSerialization.data(withJSONObject:lines,options:.sortedKeys)
                try bytes.write(to:url.appendingPathExtension("json"),options:.atomic)
                print("PARSED",url.lastPathComponent,lines.count)
            }catch{if !bad {throw error};print("REFUSED",url.lastPathComponent)}
            let after=try Data(contentsOf:url);precondition(src==after)
        }
    }
}
