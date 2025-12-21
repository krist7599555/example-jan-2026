declare global {
  interface String {
    indent(amout: number, indent_string?: string): string
  }
}

String.prototype.indent = function (amout: number, indent_string = " "): string {
  return this.split('\n').map(s => indent_string.repeat(amout) + s).join('\n')
}

export { }