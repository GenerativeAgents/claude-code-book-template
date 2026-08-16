import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isColorEnabled, colorize, red } from '../../src/utils/color.js';

function ttyStream(isTTY) {
  return /** @type {NodeJS.WriteStream} */ ({ isTTY });
}

test('isColorEnabled is false when NO_COLOR is set, even on a TTY', () => {
  const original = process.env.NO_COLOR;
  process.env.NO_COLOR = '1';
  try {
    assert.equal(isColorEnabled(ttyStream(true)), false);
  } finally {
    if (original === undefined) {
      delete process.env.NO_COLOR;
    } else {
      process.env.NO_COLOR = original;
    }
  }
});

test('isColorEnabled reflects TTY-ness when NO_COLOR is unset', () => {
  const original = process.env.NO_COLOR;
  delete process.env.NO_COLOR;
  try {
    assert.equal(isColorEnabled(ttyStream(true)), true);
    assert.equal(isColorEnabled(ttyStream(false)), false);
  } finally {
    if (original !== undefined) {
      process.env.NO_COLOR = original;
    }
  }
});

test('colorize returns plain text when color is disabled', () => {
  assert.equal(colorize('hello', 'red', ttyStream(false)), 'hello');
});

test('colorize wraps text in ANSI codes when color is enabled', () => {
  const original = process.env.NO_COLOR;
  delete process.env.NO_COLOR;
  try {
    const result = red('hello', ttyStream(true));
    assert.match(result, /^\x1b\[31mhello\x1b\[0m$/);
  } finally {
    if (original !== undefined) {
      process.env.NO_COLOR = original;
    }
  }
});
