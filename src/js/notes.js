(function () {
	'use strict';

	var STORAGE_KEY = 'notesPanelPosition';

	var toggle = document.getElementById('notes-toggle');
	var panel = document.getElementById('notes-panel');
	var handle = document.getElementById('notes-drag-handle');
	var close = document.getElementById('notes-close');
	var textarea = document.getElementById('notes-textarea');
	if (!toggle || !panel || !handle || !close || !textarea) return;

	// Only the panel position survives a refresh; the text does not.
	function readPosition() {
		try {
			var value = JSON.parse(localStorage.getItem(STORAGE_KEY));
			if (value && typeof value.left === 'number' && typeof value.top === 'number') {
				return value;
			}
		} catch (e) {}
		return null;
	}

	function savePosition() {
		var rect = panel.getBoundingClientRect();
		savedPosition = {left: rect.left, top: rect.top};
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(savedPosition));
		} catch (e) {}
	}

	var savedPosition = readPosition();

	function place(left, top) {
		// Measured after the panel is visible, because offsetWidth is 0 while hidden.
		var maxLeft = Math.max(document.documentElement.clientWidth - panel.offsetWidth, 0);
		var maxTop = Math.max(document.documentElement.clientHeight - panel.offsetHeight, 0);
		left = Math.min(Math.max(left, 0), maxLeft);
		top = Math.min(Math.max(top, 0), maxTop);
		panel.style.left = left + 'px';
		panel.style.top = top + 'px';
		panel.style.right = 'auto';
		panel.style.bottom = 'auto';
		savedPosition = {left: left, top: top};
	}

	function setOpen(open) {
		panel.hidden = !open;
		toggle.setAttribute('aria-expanded', String(open));
		if (open) {
			if (savedPosition) place(savedPosition.left, savedPosition.top);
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
		var maxLeft = Math.max(document.documentElement.clientWidth - panel.offsetWidth, 0);
		var maxTop = Math.max(document.documentElement.clientHeight - panel.offsetHeight, 0);
		panel.style.left = Math.min(Math.max(ev.clientX - drag.x, 0), maxLeft) + 'px';
		panel.style.top = Math.min(Math.max(ev.clientY - drag.y, 0), maxTop) + 'px';
	});

	function endDrag() {
		if (!drag) return;
		drag = null;
		handle.classList.remove('notes-dragging');
		savePosition();
	}

	handle.addEventListener('pointerup', endDrag);
	handle.addEventListener('pointercancel', endDrag);
})();
