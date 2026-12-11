/* Tricks section menu, shared by every part of Tricks: the courses (/), Study
   (/study/, flashcards and quizzes, was Cramble) and Typing (/typing/, was
   Typefall). Each part has its own page; this builds the same menu in each.

     TricksSections.render(wrap, { current, courses, base })
       wrap     element to fill (.course-menu-wrap)
       current  a course id, 'study', 'typing', or null for all courses
       courses  [{ id, name, note }] (default: TricksSections.courses)
       base     prefix for course links: '' on the courses page, '/' elsewhere

   No inline styles or scripts, so it works under the Study and Typing CSPs. */
(function () {
  'use strict';

  // Keep in step with the courses the main page registers (the smoke test checks).
  var COURSES = [
    { id: 'vim', name: 'Vim' },
    { id: 'markdown', name: 'Markdown' },
    { id: 'regex', name: 'Regex' },
    { id: 'shell', name: 'Shell' },
    { id: 'cmd', name: 'Command Prompt' },
    { id: 'git', name: 'Git' },
    { id: 'yaml', name: 'YAML & JSON' },
    { id: 'docker', name: 'Docker' }
  ];
  var SECTIONS = [
    { id: 'study', name: 'Study', note: 'Flashcards and quizzes', href: '/study/',
      blurb: 'Flashcards that come back just before you forget them, quick quizzes and timed practice exams.' },
    { id: 'typing', name: 'Typing', note: 'Speed test and games', href: '/typing/',
      blurb: 'Test your typing speed, learn touch typing key by key, and survive the falling words.' }
  ];

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    (kids || []).forEach(function (c) { if (c != null) e.append(c); });
    return e;
  }
  function item(href, name, note, current, cls) {
    return el('a', { role: 'listitem', href: href, class: cls || null, 'aria-current': current ? 'true' : null },
      [el('strong', null, [name]), note ? el('small', null, [note]) : null]);
  }
  var CHEVRON = 'M3 4.5 6 7.5 9 4.5';

  function render(wrap, opts) {
    opts = opts || {};
    var current = opts.current || null;
    var base = opts.base == null ? '/' : opts.base;
    var courses = opts.courses || COURSES;
    var section = SECTIONS.filter(function (s) { return s.id === current; })[0];
    var course = courses.filter(function (c) { return c.id === current; })[0];
    var label = section ? section.name : course ? course.name : 'Courses';

    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 12 12');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', CHEVRON);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.6');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);

    var list = el('div', { class: 'course-list', role: 'list' });
    courses.forEach(function (c) { list.append(item(base + '#/' + c.id, c.name, c.note, c.id === current)); });
    list.append(el('p', { class: 'group', 'aria-hidden': 'true' }, ['More ways to learn']));
    SECTIONS.forEach(function (s) { list.append(item(s.href, s.name, s.note, s.id === current)); });
    list.append(item(base + '#/home', 'All courses', null, !current, 'all'));

    var menu = el('details', { class: 'course-menu' }, [
      el('summary', { 'aria-label': 'Section: ' + label }, [el('span', null, [label]), svg]),
      list
    ]);
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.open = false; });
    wrap.replaceChildren(menu);
    return menu;
  }

  document.addEventListener('click', function (e) {
    var m = document.querySelector('.course-menu[open]');
    if (m && !m.contains(e.target)) m.open = false;
  });
  document.addEventListener('keydown', function (e) {
    var m = document.querySelector('.course-menu[open]');
    if (m && e.key === 'Escape') { m.open = false; m.querySelector('summary').focus(); }
  });

  window.TricksSections = { courses: COURSES, sections: SECTIONS, render: render };

  // Study and Typing pages mark their menu spot with data-section.
  var spot = document.querySelector('.course-menu-wrap[data-section]');
  if (spot) render(spot, { current: spot.dataset.section });
})();
