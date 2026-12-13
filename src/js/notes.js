(function () {
	'use strict';

	var STORAGE_KEY = 'notesPanelPosition';
	var MIN_WIDTH = 240;
	var MIN_HEIGHT = 160;

	var toggle = document.getElementById('notes-toggle');
	var panel = document.getElementById('notes-panel');
	var handle = document.getElementById('notes-drag-handle');
	var close = document.getElementById('notes-close');
	var textarea = document.getElementById('notes-textarea');
	var resizer = document.getElementById('notes-resize');
	if (!toggle || !panel || !handle || !close || !textarea || !resizer) return;

	// Only the panel position and size survive a refresh; the text does not.
	function readGeometry() {
		try {
			var value = JSON.parse(localStorage.getItem(STORAGE_KEY));
			if (value && typeof value.left === 'number' && typeof value.top === 'number') {
				return value;
			}
		} catch (e) {}
		return null;
	}

	var savedGeometry = readGeometry();

	function saveGeometry() {
		var rect = panel.getBoundingClientRect();
		savedGeometry = {left: rect.left, top: rect.top, width: rect.width, height: rect.height};
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(savedGeometry));
		} catch (e) {}
	}

	function clamp(value, min, max) {
		return Math.min(Math.max(value, min), Math.max(max, min));
	}

	function viewport() {
		return {
			width: document.documentElement.clientWidth,
			height: document.documentElement.clientHeight,
		};
	}

	// Restores a saved geometry, clamped so the panel stays inside the viewport.
	function applyGeometry(geometry) {
		var viewportSize = viewport();
		var width = clamp(Number(geometry.width) || panel.offsetWidth, MIN_WIDTH, viewportSize.width);
		var height = clamp(Number(geometry.height) || panel.offsetHeight, MIN_HEIGHT, viewportSize.height);
		panel.style.width = width + 'px';
		panel.style.height = height + 'px';
		panel.style.left = clamp(geometry.left, 0, viewportSize.width - width) + 'px';
		panel.style.top = clamp(geometry.top, 0, viewportSize.height - height) + 'px';
		panel.style.right = 'auto';
		panel.style.bottom = 'auto';
		var rect = panel.getBoundingClientRect();
		savedGeometry = {left: rect.left, top: rect.top, width: rect.width, height: rect.height};
	}

	function setOpen(open) {
		panel.hidden = !open;
		toggle.setAttribute('aria-expanded', String(open));
		if (open) {
			if (savedGeometry) applyGeometry(savedGeometry);
			textarea.focus();
		} else {
			toggle.focus();
		}
	}

	toggle.addEventListener('click', function () {
		setOpen(panel.hidden);
	});

	close.addEventListener('click', function () {
		setOpen(false);
	});

	panel.addEventListener('keydown', function (ev) {
		if (ev.key === 'Escape') {
			ev.stopPropagation();
			setOpen(false);
		}
	});

	// Alt/Option+N opens and focuses the scratchpad, Alt/Option+M closes it.
	function shortcutLetter(ev, letter) {
		return ev.code === 'Key' + letter ||
			(ev.key && ev.key.toLowerCase() === letter.toLowerCase());
	}

	document.addEventListener('keydown', function (ev) {
		if (!ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
		if (shortcutLetter(ev, 'N')) {
			ev.preventDefault();
			setOpen(true);
		} else if (shortcutLetter(ev, 'M')) {
			ev.preventDefault();
			if (!panel.hidden) setOpen(false);
		}
	});

	// Drag by the title bar. Pointer capture keeps the drag alive outside the panel.
	var drag = null;

	handle.addEventListener('pointerdown', function (ev) {
		if (ev.button !== 0 || ev.target === close) return;
		var rect = panel.getBoundingClientRect();
		drag = {x: ev.clientX - rect.left, y: ev.clientY - rect.top};
		panel.style.left = rect.left + 'px';
		panel.style.top = rect.top + 'px';
		panel.style.right = 'auto';
		panel.style.bottom = 'auto';
		handle.setPointerCapture(ev.pointerId);
		handle.classList.add('notes-dragging');
		ev.preventDefault();
	});

	handle.addEventListener('pointermove', function (ev) {
		if (!drag) return;
		var viewportSize = viewport();
		var maxLeft = Math.max(viewportSize.width - panel.offsetWidth, 0);
		var maxTop = Math.max(viewportSize.height - panel.offsetHeight, 0);
		panel.style.left = clamp(ev.clientX - drag.x, 0, maxLeft) + 'px';
		panel.style.top = clamp(ev.clientY - drag.y, 0, maxTop) + 'px';
	});

	function endDrag() {
		if (!drag) return;
		drag = null;
		handle.classList.remove('notes-dragging');
		saveGeometry();
	}

	handle.addEventListener('pointerup', endDrag);
	handle.addEventListener('pointercancel', endDrag);

	// Drag the bottom-right corner to resize. The top-left corner stays put.
	var resize = null;

	resizer.addEventListener('pointerdown', function (ev) {
		if (ev.button !== 0) return;
		var rect = panel.getBoundingClientRect();
		resize = {x: ev.clientX, y: ev.clientY, width: rect.width, height: rect.height, left: rect.left, top: rect.top};
		panel.style.left = rect.left + 'px';
		panel.style.top = rect.top + 'px';
		panel.style.width = rect.width + 'px';
		panel.style.height = rect.height + 'px';
		panel.style.right = 'auto';
		panel.style.bottom = 'auto';
		resizer.setPointerCapture(ev.pointerId);
		ev.preventDefault();
	});

	resizer.addEventListener('pointermove', function (ev) {
		if (!resize) return;
		var viewportSize = viewport();
		var width = clamp(resize.width + (ev.clientX - resize.x), MIN_WIDTH, viewportSize.width);
		var height = clamp(resize.height + (ev.clientY - resize.y), MIN_HEIGHT, viewportSize.height);
		// Slide the panel back inside the viewport if growing would cross its edge.
		panel.style.left = Math.max(Math.min(resize.left, viewportSize.width - width), 0) + 'px';
		panel.style.top = Math.max(Math.min(resize.top, viewportSize.height - height), 0) + 'px';
		panel.style.width = width + 'px';
		panel.style.height = height + 'px';
	});

	function endResize() {
		if (!resize) return;
		resize = null;
		saveGeometry();
	}

	resizer.addEventListener('pointerup', endResize);
	resizer.addEventListener('pointercancel', endResize);
})();
