(function () {
	'use strict';

	var MAX_DIGITS = 15;

	var $toggle = $('#toggle-calculator');
	var $calculator = $('#calculator');
	var $display = $('#calculator-display');
	var $referenceHP = $('#calculator-reference-hp');
	var $fractionsError = $('#calculator-fractions-error');
	if (!$toggle.length || !$calculator.length || !$display.length) return;

	var expression = '';
	var lastResult = null;
	var justEvaluated = false;
	var hasError = false;

	function show(value) {
		$display.val(value || '0');
	}

	function reset() {
		expression = '';
		lastResult = null;
		justEvaluated = false;
		hasError = false;
		$fractionsError.prop('hidden', true);
		show('0');
	}

	function setError() {
		expression = '';
		lastResult = null;
		justEvaluated = false;
		hasError = true;
		show('Error');
	}

	function formatNumber(value) {
		if (!isFinite(value)) return null;
		return String(parseFloat(value.toPrecision(12)));
	}

	function currentNumber() {
		var match = expression.match(/[0-9.]*$/);
		return match ? match[0] : '';
	}

	function appendDigit(digit) {
		var number = currentNumber();
		if (digit === '.') {
			if (number.indexOf('.') === -1) {
				expression += number === '' ? '0.' : '.';
			}
		} else if (number === '0') {
			expression = expression.slice(0, -1) + digit;
		} else if (number.length < MAX_DIGITS) {
			expression += digit;
		}
	}

	function appendOperator(operator) {
		if (expression === '') {
			if (operator === '-') expression = '-';
			return;
		}
		var last = expression.slice(-1);
		if (last === '.') {
			expression = expression.slice(0, -1) + operator;
		} else if (/[+\-*/]/.test(last)) {
			if (operator === '-' && /[*/]/.test(last)) {
				expression += '-';
			} else {
				expression = expression.slice(0, -1) + operator;
			}
		} else {
			expression += operator;
		}
	}

	function appendSymbol(symbol) {
		if (hasError) {
			hasError = false;
			expression = '';
		}
		if (justEvaluated) {
			expression = /[0-9.]/.test(symbol) ? '' : lastResult;
			justEvaluated = false;
		}
		if (/[0-9.]/.test(symbol)) {
			appendDigit(symbol);
		} else {
			appendOperator(symbol);
		}
		show(expression);
	}

	function evaluate(source) {
		var pos = 0;

		function parseNumber() {
			var match = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(source.slice(pos));
			if (!match) throw new Error('Invalid number');
			pos += match[0].length;
			var value = parseFloat(match[0]);
			if (!isFinite(value)) throw new Error('Invalid number');
			return value;
		}

		function parseFactor() {
			if (source.charAt(pos) === '-') {
				pos++;
				return -parseFactor();
			}
			if (source.charAt(pos) === '+') {
				pos++;
				return parseFactor();
			}
			return parseNumber();
		}

		function parseTerm() {
			var value = parseFactor();
			while (source.charAt(pos) === '*' || source.charAt(pos) === '/') {
				var operator = source.charAt(pos++);
				var right = parseFactor();
				if (operator === '/' && right === 0) throw new Error('Division by zero');
				value = operator === '*' ? value * right : value / right;
			}
			return value;
		}

		function parseExpression() {
			var value = parseTerm();
			while (source.charAt(pos) === '+' || source.charAt(pos) === '-') {
				var operator = source.charAt(pos++);
				var right = parseTerm();
				value = operator === '+' ? value + right : value - right;
			}
			return value;
		}

		try {
			var result = parseExpression();
			if (pos !== source.length || !isFinite(result)) return null;
			return result;
		} catch (e) {
			return null;
		}
	}

	function equals() {
		if (hasError) return;
		var source = expression.replace(/[+\-*/.]+$/, '');
		if (source === '' || source === '-') return;
		var result = evaluate(source);
		if (result === null) {
			setError();
			return;
		}
		var formatted = formatNumber(result);
		if (formatted === null) {
			setError();
			return;
		}
		expression = formatted;
		lastResult = formatted;
		justEvaluated = true;
		show(expression);
	}

	function backspace() {
		if (hasError || justEvaluated) {
			reset();
			return;
		}
		expression = expression.slice(0, -1);
		show(expression);
	}

	function handleKey(key) {
		if (/^[0-9.]$/.test(key)) {
			appendSymbol(key);
		} else if (key === '+' || key === '-' || key === '*' || key === '/') {
			appendSymbol(key);
		} else if (key === 'x' || key === 'X') {
			appendSymbol('*');
		} else if (key === '=' || key === 'equals' || key === 'Enter') {
			equals();
		} else if (key === 'c' || key === 'C' || key === 'clear' || key === 'Escape') {
			reset();
		} else if (key === 'Backspace' || key === 'backspace') {
			backspace();
		} else {
			return false;
		}
		return true;
	}

	function useFraction(denominator) {
		var hp = Math.floor(Number($referenceHP.val()));
		if (!(hp > 0)) {
			$fractionsError.prop('hidden', false);
			return;
		}
		$fractionsError.prop('hidden', true);
		var value = String(computeHPFraction(hp, denominator));
		for (var i = 0; i < value.length; i++) {
			appendSymbol(value.charAt(i));
		}
	}

	function setOpen(open) {
		$calculator.prop('hidden', !open);
		$toggle.attr('aria-expanded', String(open));
		$toggle.text(open ? 'Close calculator' : 'Open calculator');
		$toggle.attr('title', open ?
			'Close the basic calculator (Option/Alt+W or Ctrl/Cmd+])' :
			'Open the basic calculator (Option/Alt+Q or Ctrl/Cmd+[)');
		if (open) {
			$display.trigger('focus');
		} else {
			$toggle.trigger('focus');
		}
	}

	$toggle.on('click', function () {
		setOpen($calculator.prop('hidden'));
	});

	$calculator.on('click', 'button[data-calc-key]', function () {
		handleKey($(this).attr('data-calc-key'));
	});

	$calculator.on('click', 'button[data-fraction]', function () {
		useFraction(Number($(this).attr('data-fraction')));
	});
	$referenceHP.on('input', function () {
		$fractionsError.prop('hidden', true);
	});

	$(document).on('keydown', function (ev) {
		// jQuery 1.9's event wrapper drops `code`; read it from the native event.
		var code = (ev.originalEvent && ev.originalEvent.code) || ev.code;
		if (ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey &&
			(code === 'KeyQ' || code === 'KeyW')) {
			ev.preventDefault();
			setOpen(code === 'KeyQ');
			return;
		}
		if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey &&
			(ev.key === '[' || ev.key === ']' ||
				ev.code === 'BracketLeft' || ev.code === 'BracketRight')) {
			ev.preventDefault();
			setOpen(ev.key === '[' || ev.code === 'BracketLeft');
			return;
		}
		if (ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
			var fractionMatch = /^(?:Digit|Numpad)([1-7])$/.exec(code || '');
			if (fractionMatch) {
				if ($calculator.prop('hidden')) return;
				ev.preventDefault();
				useFraction(HP_FRACTION_DENOMINATORS[Number(fractionMatch[1]) - 1]);
				return;
			}
		}
		if ($calculator.prop('hidden') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
		var target = ev.target;
		if (target !== $display[0]) {
			if (target.isContentEditable) return;
			if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.nodeName)) return;
			if (/^(BUTTON|A)$/.test(target.nodeName) &&
				!$calculator[0].contains(target)) {
				return;
			}
		}
		if (handleKey(ev.key)) ev.preventDefault();
	});
})();
