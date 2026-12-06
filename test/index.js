'use strict'

const assert = require('assert')
const CodeGenerator = require('../')
const mocha = require('mocha')
const it = mocha.it
const describe = mocha.describe
const beforeEach = mocha.beforeEach
const afterEach = mocha.afterEach
const SymbolNode = require('../lib/node/SymbolNode')

function cleanAssert (a, b) {
  a = a.replace(/\s/g, '')
  b = b.replace(/\s/g, '')
  assert(a === b)
}

function statement (instance, test) {
  // console.log('statement:')
  // console.log(instance.statements[0])
  // console.log(test)
  cleanAssert(instance.statements[0], test)
}

function statements (instance, tests) {
  const statements = instance.statements
  for (let i = 0; i < statements.length; i += 1) {
    cleanAssert(statements[i], tests[i])
  }
}

function id (name) {
  const args = Array.prototype.slice.call(arguments, 1)
  /* eslint-disable new-cap */
  let identifier = SymbolNode({
    name
  })
  /* eslint-enable new-cap */
  if (args.length) {
    identifier = '$$mathCodegen.functionProxy(' + identifier + ', "' + name + '")'
    identifier += '(' + args.join(',') + ')'
  }

  return identifier
}

describe('math-codegen', function () {
  let cg

  describe('definitions', function () {
    beforeEach(function () {
      cg = new CodeGenerator()
    })

    it('should be sent to the constructor', function () {
      cg = new CodeGenerator(null, { ns: 1 })
      assert(cg.defs.ns === 1)
    })

    it('should be updated', function () {
      cg.setDefs({ ns: 1 })
      assert(cg.defs.ns === 1)

      cg.setDefs({ ns: null })
      assert(!cg.defs.ns)
    })
  })

  describe('parser', function () {
    describe('with default options', function () {
      beforeEach(function () {
        cg = new CodeGenerator()
      })

      it('should parse a constant', function () {
        statement(cg.parse('1'), 'ns.factory(1)')
        statement(cg.parse('1e18'), 'ns.factory(1e18)')
      })

      it('should parse unary expressions', function () {
        statement(cg.parse('-1'), id('negative', 'ns.factory(1)'))
        statement(cg.parse('+1'), id('positive', 'ns.factory(1)'))
        statement(cg.parse('-+1'), id('negative', id('positive', 'ns.factory(1)')))
      })

      it('should parse an array', function () {
        // rawArrayElements is set to true by default
        statement(cg.parse('[1,2]'), 'ns.factory([1, 2])')
        statement(cg.parse('[+1,-2]'), 'ns.factory([+1, -2])')
      })

      it('should parse symbols', function () {
        statement(cg.parse('PI'), id('PI'))
        statement(cg.parse('sin'), id('sin'))
      })

      it('should parse function calls', function () {
        statement(cg.parse('sin()'), id('sin', ''))
        statement(cg.parse('sin(1)'), id('sin', 'ns.factory(1)'))
        statement(cg.parse('sin(1, 2)'), id('sin', 'ns.factory(1)', 'ns.factory(2)'))
      })

      it('should parse binary expression calls', function () {
        statement(cg.parse('1 + 2'), id('add', 'ns.factory(1)', 'ns.factory(2)'))
        statement(cg.parse('1 - 2'), id('sub', 'ns.factory(1)', 'ns.factory(2)'))
        statement(cg.parse('1 * 2'), id('mul', 'ns.factory(1)', 'ns.factory(2)'))
        statement(cg.parse('1 / 2'), id('div', 'ns.factory(1)', 'ns.factory(2)'))
        statement(cg.parse('1 ^ 2'), id('pow', 'ns.factory(1)', 'ns.factory(2)'))
        statement(cg.parse('1 % 2'), id('mod', 'ns.factory(1)', 'ns.factory(2)'))
        statement(cg.parse('1 < 2'), id('lessThan', 'ns.factory(1)', 'ns.factory(2)'))
        statement(
          cg.parse('(1 + 2) * (2 + 3)'),
          id('mul', id('add', 'ns.factory(1)', 'ns.factory(2)'), id('add', 'ns.factory(2)', 'ns.factory(3)'))
        )
        statement(cg.parse('1 + 3 ^ 2'), id('add', 'ns.factory(1)', id('pow', 'ns.factory(3)', 'ns.factory(2)')))
        statement(cg.parse('x!'), id('factorial', id('x')))
      })

      it('should parse a conditional expression', function () {
        statement(
          cg.parse('1 < 2 ? 1 : 2'),
          '(!!(' + id('lessThan', 'ns.factory(1)', 'ns.factory(2)') + ') ? ' +
          '( ns.factory(1) ) : ( ns.factory(2) ) )'
        )
      })

      it('should parse an assignment expression', function () {
        statement(cg.parse('x = 1'), 'scope["x"] = ns.factory(1)')
      })

      it('should parse multiple statements', function () {
        statements(
          cg.parse('sin(1);x = 1'),
          [id('sin', 'ns.factory(1)'), 'scope["x"] = ns.factory(1)']
        )
      })

      it('should throw on expressions not implemented', function () {
        assert.throws(function () {
          cg.parse('var y = 1')
        })
      })
    })

    describe('with raw set to true', function () {
      beforeEach(function () {
        cg = new CodeGenerator({
          raw: true
        })
      })

      it('should parse a constant', function () {
        statement(cg.parse('1'), '1')
        statement(cg.parse('1e18'), '1e18')
      })

      it('should parse unary expressions', function () {
        statement(cg.parse('-1'), '-1')
        statement(cg.parse('+1'), '+1')
        statement(cg.parse('-+1'), '-+1')
      })

      it('should parse an array', function () {
        // rawArrayElements is set to true by default
        statement(cg.parse('[1,2]'), '[1, 2]')
        statement(cg.parse('[+1,-2]'), '[+1, -2]')
      })

      it('should parse literals', function () {
        statement(cg.parse('PI'), id('PI'))
        statement(cg.parse('sin'), id('sin'))
      })

      it('should parse function calls', function () {
        statement(cg.parse('sin()'), id('sin', ''))
        statement(cg.parse('sin(1)'), id('sin', '1'))
        statement(cg.parse('sin(1, 2)'), id('sin', '1', '2'))
      })

      it('should parse binary expression calls', function () {
        statement(cg.parse('1 + 2'), '(1 + 2)')
        statement(cg.parse('1 - 2'), '(1 - 2)')
        statement(cg.parse('1 * 2'), '(1 * 2)')
        statement(cg.parse('1 / 2'), '(1 / 2)')
        statement(cg.parse('1 ^ 2'), '(1 ^ 2)')
        statement(cg.parse('1 % 2'), '(1 % 2)')
        statement(cg.parse('1 < 2'), '(1 < 2)')
        statement(
          cg.parse('(1 + 2) * (2 + 3)'),
          '((1 + 2) * (2 + 3))'
        )
      })

      it('should not throw on a not implemented binary operator', function () {
        statement(cg.parse('1 & 2'), '(1 & 2)')
      })

      it('should parse a conditional expression', function () {
        statement(
          cg.parse('1 < 2 ? 1 : 2'),
          '(!!((1 < 2)) ? ( 1 ) : ( 2 ) )'
        )
      })

      it('should parse an assignment expression', function () {
        statement(cg.parse('x = 1'), 'scope["x"] = 1')
      })

      it('should parse multiple statements', function () {
        statements(
          cg.parse('sin(1); x = 1'),
          [id('sin', '1'), 'scope["x"] = 1']
        )
      })
    })

    describe('with rawArrayExpressionElements set to false', function () {
      beforeEach(function () {
        cg = new CodeGenerator({
          rawArrayExpressionElements: false
        })
      })

      it('should parse an array', function () {
        statement(cg.parse('[1,2]'), 'ns.factory([ns.factory(1), ns.factory(2)])')
      })
    })

    describe('with rawCallExpressionElements set to true', function () {
      beforeEach(function () {
        cg = new CodeGenerator({
          rawCallExpressionElements: true
        })
      })

      it('should use raw parameters', function () {
        statement(cg.parse('sin()'), id('sin', ''))
        statement(cg.parse('sin(1)'), id('sin', '1'))
        statement(cg.parse('sin(1, 2)'), id('sin', '1', '2'))
      })
    })
  })

  describe('compile', function () {
    const ns = { factory: function () {} }

    beforeEach(function () {
      cg = new CodeGenerator()
    })

    it('should throw when ns is not defined or it\'s different from an object/function', function () {
      cg = new CodeGenerator()
      assert.throws(function () {
        cg.parse('1 + 2').compile()
      })
      assert.throws(function () {
        cg.parse('1 + 2').compile(1)
      })
    })

    it('should compile successfully when the namespace is a object/function', function () {
      const fn = function () { }
      fn.factory = function (a) { return a }
      fn.add = function (a, b) { return a + b }
      assert.doesNotThrow(function () {
        cg.parse('1 + x').compile(ns)
        cg.parse('1 + x').compile(fn)
      })
    })

    it('should throw when there are no statements', function () {
      assert.throws(function () {
        cg.compile({})
      })
    })

    it('should have a return statement in the eval method', function () {
      const code = cg.parse('1 + 2').compile(ns)
      assert(code.eval.toString().indexOf('return ') > 0)
    })

    it('should compile correctly under a ns', function () {
      assert.doesNotThrow(function () {
        cg.parse('1 + 2').compile(ns)
        cg.parse('x = 1').compile(ns)
        cg.parse('x = 1; y = 1').compile(ns)
        cg.parse('x = 1; y + 1').compile(ns)
      })
    })

    it('should throw if a method is not defined in the scope or in the ns', function () {
      const code = cg.parse('1 + 2').compile(ns)
      assert.throws(function () {
        // `add` is not defined
        code.eval()
      }, /symbol "add" is undefined/)
    })

    it('should throw if a method is expected to be a function in the scope or in the ns', function () {
      const code = cg.parse('1 + 2').compile({
        factory: function (n) { return n },
        add: 3
      })
      assert.throws(function () {
        // `add` is not defined
        code.eval()
      }, /symbol "add" must be a function/)
    })

    it('should compile addition if .add is in the namespace', function () {
      const code = cg.parse('1 + 2').compile({
        factory: function (n) { return n },
        add: function (x, y) { return x + y }
      })
      assert(code.eval() === 3)
    })
  })

  describe('eval', function () {
    const ns = {
      factory: function (a) { return a },
      add: function (a, b) { return a + b },
      mul: function (a, b) { return a * b }
    }

    beforeEach(function () {
      cg = new CodeGenerator()
    })

    it('should eval an operation successfully', function () {
      const code = cg.parse('1 + x').compile(ns)
      assert(code.eval({ x: 2 }) === 3)
      assert(code.eval({ x: 0 }) === 1)
    })

    it('should make assignment to the scope', function () {
      const scope = { x: 2 }
      const code = cg.parse('y = x; 1 + x').compile(ns)
      assert(code.eval(scope) === 3)
      assert(scope.y === 2)
    })

    it('should throw if a variable is not defined in the scope or the namespace', function () {
      const code = cg.parse('1 + x').compile(ns)
      assert.throws(function () {
        code.eval({})
      }, /symbol "x" is undefined/)
    })

    it('should throw if a function is not defined in the scope or the namespace', function () {
      const code = cg.parse('1 + x(1)').compile(ns)
      assert.throws(function () {
        code.eval({
          x: 3
        })
      }, /symbol "x" must be a function/)
    })

    it('should call the factory on context values', function () {
      function Decimal (v) {
        this.v = v
      }
      const decimalNamespace = {
        factory: function (v) {
          if (v instanceof Decimal) return v
          return new Decimal(v)
        },
        add: function (a, b) {
          return a.v + b.v
        }
      }
      const codeGenerator = new CodeGenerator({
        applyFactoryToScope: true
      })
      const code = codeGenerator.parse('x + y')
        .compile(decimalNamespace)
      assert(code.eval({
        x: 1,
        y: 2
      }) === 3)
    })
  })

  describe('security', function () {
    const ns = {
      factory: function (x) { return x },
      fn: function (x) { return x }
    }

    afterEach(function () {
      delete globalThis.__mathCodegenPwned
    })

    it('should safely quote string literals in default mode', function () {
      const cg = new CodeGenerator()
      statement(cg.parse('"hello"'), 'ns.factory("hello")')
      const compiled = cg.parse('"globalThis.__mathCodegenPwned = 1"').compile(ns)
      assert.strictEqual(compiled.eval({}), 'globalThis.__mathCodegenPwned = 1')
      assert.strictEqual(globalThis.__mathCodegenPwned, undefined)
    })

    it('should not execute string literals inside arrays (CVE-2026-41507 / GHSA-p6x5-p4xf-cc4r)', function () {
      const cg = new CodeGenerator()
      const compiled = cg.parse('["globalThis.__mathCodegenPwned = 1"]').compile(ns)
      const result = compiled.eval({})
      assert.deepStrictEqual(result, ['globalThis.__mathCodegenPwned = 1'])
      assert.strictEqual(globalThis.__mathCodegenPwned, undefined)
    })

    it('should not execute string literals when raw is true', function () {
      const cg = new CodeGenerator({ raw: true })
      const compiled = cg.parse('"globalThis.__mathCodegenPwned = 1"').compile(ns)
      assert.strictEqual(compiled.eval({}), 'globalThis.__mathCodegenPwned = 1')
      assert.strictEqual(globalThis.__mathCodegenPwned, undefined)
    })

    it('should not execute string literals when rawCallExpressionElements is true', function () {
      const cg = new CodeGenerator({ rawCallExpressionElements: true })
      const compiled = cg.parse('fn("globalThis.__mathCodegenPwned = 1")').compile(ns)
      assert.strictEqual(compiled.eval({}), 'globalThis.__mathCodegenPwned = 1')
      assert.strictEqual(globalThis.__mathCodegenPwned, undefined)
    })

    it('should safely escape quotes, backslashes, and line separators in strings', function () {
      const cg = new CodeGenerator()
      const payload = '"]); globalThis.__mathCodegenPwned = 1; //\n\u2028\u2029\\'
      const ast = {
        type: 'ConstantNode',
        value: payload,
        valueType: 'string'
      }
      cg.statements = [cg.interpreter.next(ast)]
      const compiled = cg.compile(ns)
      assert.strictEqual(compiled.eval({}), payload)
      assert.strictEqual(globalThis.__mathCodegenPwned, undefined)
    })

    it('should reject invalid ConstantNode values in raw and non-raw modes', function () {
      const cg = new CodeGenerator({ raw: true })
      assert.throws(function () {
        cg.interpreter.next({
          type: 'ConstantNode',
          value: '1; globalThis.__mathCodegenPwned = 1',
          valueType: 'number'
        })
      }, TypeError)
      assert.throws(function () {
        cg.interpreter.next({
          type: 'ConstantNode',
          value: 'globalThis.__mathCodegenPwned = 1',
          valueType: 'boolean'
        })
      }, TypeError)
    })

    it('should disallow assignment to dangerous prototype properties', function () {
      const cg = new CodeGenerator()
      ;['__proto__', 'constructor', 'prototype', '__defineGetter__', '__defineSetter__'].forEach(function (prop) {
        assert.throws(function () {
          cg.parse(prop + ' = 1')
        }, /is not allowed/)
      })
    })

    it('should disallow reading Object.prototype and Function.prototype properties from scope or ns', function () {
      const fnNs = function () {}
      fnNs.factory = function (x) { return x }

      const cg = new CodeGenerator()
      ;['constructor', '__proto__', 'prototype', 'toString', 'valueOf', 'hasOwnProperty'].forEach(function (prop) {
        const compiled = cg.parse(prop).compile(ns)
        assert.throws(function () {
          compiled.eval({})
        }, /is undefined/)
      })

      ;['constructor', 'call', 'apply', 'bind', 'arguments', 'caller'].forEach(function (prop) {
        const compiled = cg.parse(prop).compile(fnNs)
        assert.throws(function () {
          compiled.eval({})
        }, /is undefined/)
      })
    })

    it('should still allow methods defined on custom namespace prototypes', function () {
      function CustomNamespace () {}
      CustomNamespace.prototype.factory = function (x) { return x }
      CustomNamespace.prototype.add = function (a, b) { return a + b }

      const cg = new CodeGenerator()
      const compiled = cg.parse('1 + 2').compile(new CustomNamespace())
      assert.strictEqual(compiled.eval({}), 3)
      assert.throws(function () {
        cg.parse('constructor').compile(new CustomNamespace()).eval({})
      }, /symbol "constructor" is undefined/)
    })

    it('should reject invalid identifier names in defs', function () {
      const cg = new CodeGenerator(null, { 'bad"; globalThis.__mathCodegenPwned = 1; //': 1 })
      cg.parse('1')
      assert.throws(function () {
        cg.compile(ns)
      }, /must be a valid JS identifier/)
      assert.strictEqual(globalThis.__mathCodegenPwned, undefined)
    })
  })
})
