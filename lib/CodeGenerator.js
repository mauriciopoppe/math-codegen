'use strict'

const Parser = require('mr-parser').Parser
const Interpreter = require('./Interpreter')
const extend = require('extend')

const IDENTIFIER = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/

function hasSafeProperty (obj, prop) {
  if (!obj || (typeof obj !== 'object' && typeof obj !== 'function')) {
    return false
  }
  if (prop === '__proto__' || prop === 'prototype' || prop === 'constructor') {
    return false
  }
  if (typeof obj === 'function' && (prop === 'arguments' || prop === 'caller')) {
    return false
  }
  if (Object.prototype.hasOwnProperty.call(obj, prop)) {
    return true
  }
  if (!(prop in obj)) {
    return false
  }
  if (prop in Object.prototype) {
    return false
  }
  if (typeof obj === 'function' && prop in Function.prototype) {
    return false
  }
  return true
}

function CodeGenerator (options, defs) {
  this.statements = []
  this.defs = defs || {}
  this.interpreter = new Interpreter(this, options)
}

CodeGenerator.prototype.setDefs = function (defs) {
  this.defs = extend(this.defs, defs)
  return this
}

CodeGenerator.prototype.compile = function (namespace) {
  const self = this
  if (!namespace || !(typeof namespace === 'object' || typeof namespace === 'function')) {
    throw TypeError('namespace must be an object')
  }
  if (typeof namespace.factory !== 'function') {
    throw TypeError('namespace.factory must be a function')
  }

  // definitions available in the function
  // each property under this.defs is mapped to local variables
  // e.g
  //
  //  function (defs) {
  //    var ns = defs['ns']
  //    // code generated for the expression
  //  }
  this.defs.ns = namespace
  this.defs.$$mathCodegen = {
    getProperty: function (symbol, scope, ns) {
      function applyFactoryIfNeeded (value) {
        if (self.interpreter.options.applyFactoryToScope && typeof value !== 'function') {
          return ns.factory(value)
        }
        return value
      }

      if (hasSafeProperty(scope, symbol)) {
        return applyFactoryIfNeeded(scope[symbol])
      }
      if (hasSafeProperty(ns, symbol)) {
        return applyFactoryIfNeeded(ns[symbol])
      }
      throw SyntaxError('symbol "' + symbol + '" is undefined')
    },
    functionProxy: function (fn, name) {
      if (typeof fn !== 'function') {
        throw SyntaxError('symbol "' + name + '" must be a function')
      }
      return fn
    }
  }
  this.defs.$$processScope = this.defs.$$processScope || function () {}

  const defsCode = Object.keys(this.defs).map(function (name) {
    if (!IDENTIFIER.test(name)) {
      throw new Error('def name "' + name + '" must be a valid JS identifier')
    }
    return 'var ' + name + ' = defs[' + JSON.stringify(name) + ']'
  })

  // statement join
  if (!this.statements.length) {
    throw Error('there are no statements saved in this generator, make sure you parse an expression before compiling it')
  }

  // last statement is always a return statement
  this.statements[this.statements.length - 1] = 'return ' + this.statements[this.statements.length - 1]

  const code = this.statements.join(';')
  const factoryCode = defsCode.join('\n') + '\n' + [
    'return {',
    '  eval: function (scope) {',
    '    scope = scope || {}',
    '    $$processScope(scope)',
    '    ' + code,
    '  },',
    '  code: ' + JSON.stringify(code),
    '}'
  ].join('\n')

  /* eslint-disable */
  var factory = new Function('defs', factoryCode)
  return factory(this.defs)
  /* eslint-enable */
}

CodeGenerator.prototype.parse = function (code) {
  const self = this
  const program = new Parser().parse(code)
  this.statements = program.blocks.map(function (statement) {
    return self.interpreter.next(statement)
  })
  return this
}

module.exports = CodeGenerator
