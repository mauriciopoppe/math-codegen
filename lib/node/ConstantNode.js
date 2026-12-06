'use strict'

const NUMBER_LITERAL = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/

module.exports = function (node) {
  let value
  if (node.valueType === 'string') {
    value = JSON.stringify(String(node.value))
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029')
  } else if (node.valueType === 'number') {
    const rawNumber = String(node.value)
    if (!NUMBER_LITERAL.test(rawNumber)) {
      throw new TypeError('invalid number constant')
    }
    value = rawNumber
  } else if (node.valueType === 'boolean') {
    if (node.value !== true && node.value !== false && node.value !== 'true' && node.value !== 'false') {
      throw new TypeError('invalid boolean constant')
    }
    value = String(node.value)
  } else if (node.valueType === 'null') {
    value = 'null'
  } else if (node.valueType === 'undefined') {
    value = 'undefined'
  } else {
    throw new TypeError('unsupported constant type "' + node.valueType + '"')
  }

  if (this.options.raw) {
    return value
  }
  return this.options.factory + '(' + value + ')'
}
