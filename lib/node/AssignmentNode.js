'use strict'

const DISALLOWED_PROPERTIES = new Set([
  '__proto__',
  'prototype',
  'constructor',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__'
])

module.exports = function (node) {
  if (DISALLOWED_PROPERTIES.has(node.name)) {
    throw new SyntaxError('assignment to "' + node.name + '" is not allowed')
  }
  return 'scope[' + JSON.stringify(node.name) + '] = ' + this.next(node.expr)
}
