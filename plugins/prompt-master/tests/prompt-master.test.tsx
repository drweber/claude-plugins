import { expect, test } from 'claude-code/testing'

import { languageOf, parseFirst, uiLangOf } from '../hooks/register'

const BAND = {
  plugin: 'prompt-master',
  surface: 'desktop',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

test('the button is there even before anything is typed', async $ => {
  const ui = await $.ui.mount(BAND)

  expect(await ui.find({ type: 'Button', key: 'rewrite' })).toBeDefined()
  await ui.unmount()
})

test('a survey takes the band', async $ => {
  const ui = await $.ui.mount({ ...BAND, props: { ...BAND.props, hasSurvey: true } })

  expect(await ui.find({ type: 'Button' })).toBeUndefined()
  await ui.unmount()
})

test('/prompt-master rewrites its argument into the box', async ($, on) => {
  let box = ''
  on('command.register', () => ({ value: { command: 'prompt-master' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', () => ({
    value: {
      isAnswered: true,
      text: 'Сильный промпт',
      usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
    },
  }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const r = await $.command.run({ command: 'prompt-master', args: 'черновик', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })

  expect(box).toBe('Сильный промпт')
  expect(r.text).toContain('Промпт переписан')
})

test('the button rewrites the draft and can put it back', async ($, on) => {
  let box = 'сделай мне скрипт для бэкапа'
  const asked: string[] = []
  const toasts: string[] = []

  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', (_, e) => {
    asked.push(e.prompt)

    return {
      value: {
        isAnswered: true,
        text: '  Напиши bash-скрипт для бэкапа [какой папки?]  ',
        usage: {
          input_tokens: 1,
          output_tokens: 1,
          cache_read_input_tokens: 0,
          cache_creation_input_tokens: 0,
        },
      },
    }
  })
  on('ui.toast', (_, e) => {
    toasts.push(e.text)

    return { value: undefined }
  })

  // A draft already in the box when the session starts shows the button.
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })

  expect(asked[0]).toContain('сделай мне скрипт для бэкапа')
  expect(asked[0]).toContain('Write in Russian.')
  expect(box).toBe('Напиши bash-скрипт для бэкапа [какой папки?]')
  expect(toasts).toEqual(['Промпт переписан — проверь и отправь'])

  await ui.press({ key: 'restore' })
  expect(box).toBe('сделай мне скрипт для бэкапа')
  await ui.unmount()
})

test('restore keeps the saved draft when the prompt box refuses it', async ($, on) => {
  let box = 'сделай мне скрипт для бэкапа'
  // The box takes the rewrite, then refuses the restore.
  let isTaking = true
  const toasts: string[] = []

  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    if (!isTaking) {
      return { isFilled: false }
    }

    box = e.text

    return { isFilled: true }
  })
  on('model.complete', () => ({
    value: {
      isAnswered: true,
      text: '{"prompt":"Напиши bash-скрипт для бэкапа"}',
      usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
    },
  }))
  on('ui.toast', (_, e) => {
    toasts.push(e.text)

    return { value: undefined }
  })

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })
  expect(box).toBe('Напиши bash-скрипт для бэкапа')

  isTaking = false
  await ui.press({ key: 'restore' })

  expect(box).toBe('Напиши bash-скрипт для бэкапа')
  expect(toasts[toasts.length - 1]).toBe('Prompt-master: поле ввода не приняло черновик. Он сохранён — нажми ↩ Вернуть черновик, чтобы попробовать ещё раз')
  expect(await ui.find({ type: 'Button', key: 'restore' })).toBeDefined()

  // Once the box takes it, the draft comes back.
  isTaking = true
  await ui.press({ key: 'restore' })
  expect(box).toBe('сделай мне скрипт для бэкапа')
  await ui.unmount()
})

test('a refused restore speaks the saved draft language, not the last run', async ($, on) => {
  let box = 'write a backup script'
  let isTaking = true
  let calls = 0
  const toasts: string[] = []

  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    if (!isTaking) {
      return { isFilled: false }
    }

    box = e.text

    return { isFilled: true }
  })
  on('model.complete', () => {
    calls += 1

    return {
      value: {
        isAnswered: true,
        text: calls === 1 ? '{"prompt":"Write a bash backup script"}' : '{"questions":[{"q":"Что именно?","options":["CLI"]}]}',
        usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
      },
    }
  })
  on('ui.toast', (_, e) => {
    toasts.push(e.text)

    return { value: undefined }
  })

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })

  // A Russian run that is cancelled leaves the English draft saved.
  box = 'сделай штуку'
  await ui.press({ key: 'rewrite' })
  await ui.press({ key: 'cancel' })

  expect((await ui.find({ type: 'Button', key: 'restore' }))?.props.label).toBe('↩ Restore draft')

  isTaking = false
  await ui.press({ key: 'restore' })

  expect(toasts[toasts.length - 1]).toBe('Prompt-master: the prompt box did not take the draft. It is still saved: press ↩ Restore draft to try again')
  await ui.unmount()
})

test('the draft language comes from its letters', () => {
  expect(languageOf('напиши тест')).toBe('Russian')
  expect(languageOf('сделай мне скрипт')).toBe('Russian')
  expect(languageOf('создай объект')).toBe('Russian')
  expect(languageOf('зроби мені скрипт, будь ласка, і перевір')).toBe('Ukrainian')
  expect(languageOf('зрабі тэст і праверка')).toBe('Belarusian')
  expect(languageOf('write a test')).toBe('the same language as the draft')
  // Other Cyrillic languages are left to the model, not forced into Russian.
  expect(languageOf('напиши тест за функцията')).toBe('the same language as the draft')
  expect(languageOf('напиши тест за функцију')).toBe('the same language as the draft')
  expect(languageOf('функцияға тест жаз')).toBe('the same language as the draft')
  expect(languageOf('това трябва да работи')).toBe('the same language as the draft')
})

test('a Cyrillic quote in an English draft does not make it Russian', () => {
  const draft = "Fix the 'Сохранить' button on the settings page so it saves the form"

  expect(languageOf(draft)).toBe('the same language as the draft')
  expect(uiLangOf(draft)).toBe('en')
  expect(languageOf('Исправь функцию getUserById в src/api/users.ts')).toBe('Russian')
  expect(languageOf('Объясни, что делает `const x = useMemo(() => compute(a, b), [a, b])`')).toBe('Russian')
})

test('an English draft quoting a Russian label is not rewritten in Russian', async ($, on) => {
  const asked: string[] = []
  on('command.register', () => ({ value: { command: 'prompt-master' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.fill', () => ({ isFilled: true }))
  on('model.complete', (_, e) => {
    asked.push(e.prompt)

    return {
      value: {
        isAnswered: true,
        text: '{"prompt":"ok"}',
        usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
      },
    }
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run({
    command: 'prompt-master',
    args: "Fix the 'Сохранить' button on the settings page so it saves the form",
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })

  expect(asked.length).toBe(1)
  expect(asked[0]).not.toContain('Write in Russian.')
  expect(asked[0]).toContain('Write in the same language as the draft.')
})

test('the first reply is read as questions or as the prompt', () => {
  expect(parseFirst('{"questions":[{"q":"Что именно?","options":["Модем","Код"]}]}')).toEqual({
    questions: [{ q: 'Что именно?', options: ['Модем', 'Код'] }],
  })
  expect(parseFirst('{"prompt":"Сделай X"}')).toEqual({ prompt: 'Сделай X' })
  expect(parseFirst('Просто текст')).toEqual({ prompt: 'Просто текст' })
  // A trailing note with braces doesn't break the JSON before it.
  expect(parseFirst('{"prompt":"Do X with {y}"} Note: {x}')).toEqual({ prompt: 'Do X with {y}' })
  // Plain text with code braces is the prompt.
  expect(parseFirst('Write f() { return 1 } in Go')).toEqual({ prompt: 'Write f() { return 1 } in Go' })
  // JSON without a usable shape never becomes the prompt.
  expect(parseFirst('{"questions": []}')).toEqual({ error: 'unusable reply' })
  expect(parseFirst('{"prompt": ""}')).toEqual({ error: 'unusable reply' })
  expect(parseFirst('{"questions": [')).toEqual({ error: 'unusable reply' })
  // Only a literal true makes a question multiple choice.
  expect(parseFirst('{"questions":[{"q":"Что проверить?","options":["Тесты","Линтер"],"multi":true},{"q":"Где?","options":["CI"],"multi":"yes"}]}')).toEqual({
    questions: [
      { q: 'Что проверить?', options: ['Тесты', 'Линтер'], multi: true },
      { q: 'Где?', options: ['CI'] },
    ],
  })
})

test('a vague draft gets questions, and the answers go into the rewrite', async ($, on) => {
  let box = 'модулятор де модулятор'
  const asked: string[] = []
  const replies = [
    JSON.stringify({
      questions: [
        { q: 'Что нужно сделать?', options: ['Объяснить принцип', 'Написать код'] },
        { q: 'Для какого сигнала?', options: ['AM', 'FM'] },
      ],
    }),
    'Напиши код FM-модулятора и демодулятора на Python',
  ]

  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', (_, e) => {
    asked.push(e.prompt)

    return {
      value: {
        isAnswered: true,
        text: replies[asked.length - 1] ?? '',
        usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
      },
    }
  })
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })

  // The draft stays as it was while the questions are open, one at a time.
  expect(box).toBe('модулятор де модулятор')
  expect(await ui.find({ type: 'Text', text: /Что нужно сделать/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Для какого сигнала/ })).toBeUndefined()

  // Picking an answer moves on to the next question.
  await ui.press({ key: 'q0o1' })
  expect(await ui.find({ type: 'Text', text: /Для какого сигнала/ })).toBeDefined()
  expect(await ui.find({ type: 'Button', key: 'back' })).toBeDefined()

  await ui.input({ key: 'a1', text: 'FM', kind: 'submit' })
  await ui.press({ key: 'write' })

  expect(asked[1]).toContain('A: Написать код')
  expect(asked[1]).toContain('A: FM')
  expect(box).toBe('Напиши код FM-модулятора и демодулятора на Python')
  expect(await ui.find({ type: 'Button', key: 'rewrite' })).toBeDefined()
  await ui.unmount()
})

test('a multiple-choice question takes several options and a typed one', async ($, on) => {
  let box = 'есть предложение сделать отчёт динамичнее'
  const asked: string[] = []
  const replies = [
    JSON.stringify({
      questions: [
        { q: 'Что добавить в отчёт?', options: ['Чекбокс ACK', 'Фильтры', 'Сортировка'], multi: true },
        { q: 'Где хранить отметки?', options: ['В файле', 'В базе'], multi: false },
      ],
    }),
    'Добавь в отчёт чекбокс ACK, фильтры и экспорт в CSV',
  ]

  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', (_, e) => {
    asked.push(e.prompt)

    return { value: { isAnswered: true, text: replies[asked.length - 1] ?? '', usage: USAGE } }
  })
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })

  expect(await ui.find({ type: 'Text', text: 'Можно выбрать несколько' })).toBeDefined()

  // Options switch on and off, and the question stays on screen.
  await ui.press({ key: 'q0o0' })
  await ui.press({ key: 'q0o1' })
  await ui.press({ key: 'q0o2' })
  await ui.press({ key: 'q0o2' })
  expect(await ui.find({ type: 'Text', text: /Что добавить/ })).toBeDefined()
  expect((await ui.find({ type: 'Button', key: 'q0o0' }))?.props.label).toBe('✓ Чекбокс ACK')
  expect((await ui.find({ type: 'Button', key: 'q0o2' }))?.props.label).toBe('Сортировка')

  // A typed answer adds to them and moves on.
  await ui.input({ key: 'a0', text: 'экспорт в CSV', kind: 'submit' })
  expect(await ui.find({ type: 'Text', text: /Где хранить/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'Можно выбрать несколько' })).toBeUndefined()

  // A single-choice question still takes one answer.
  await ui.press({ key: 'q1o1' })

  // Back on the first question, the picks and the typed answer are still there.
  await ui.press({ key: 'back' })
  expect((await ui.find({ type: 'Button', key: 'q0o1' }))?.props.label).toBe('✓ Фильтры')
  expect((await ui.find({ type: 'Input', key: 'a0' }))?.props.value).toBe('экспорт в CSV')

  await ui.press({ key: 'write' })

  expect(asked[1]).toContain('A: Чекбокс ACK, Фильтры, экспорт в CSV')
  expect(asked[1]).toContain('A: В базе')
  expect(box).toBe('Добавь в отчёт чекбокс ACK, фильтры и экспорт в CSV')
  await ui.unmount()
})

test('questions the previous version left open show from the first', async ($, on) => {
  on('state.get', (_, e) => ({
    value:
      e.key === 'clarify'
        ? { value: { draft: 'x', questions: [{ q: 'Старый вопрос?', options: ['Да'] }], answers: [''] }, version: 1 }
        : { value: undefined, version: 0 },
  }))

  const ui = await $.ui.mount(BAND)

  expect(await ui.find({ type: 'Text', text: /Старый вопрос/ })).toBeDefined()
  await ui.unmount()
})

const USAGE = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }

test('Cancel on the questions closes them and leaves the draft', async ($, on) => {
  let box = 'модулятор'
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', () => ({
    value: { isAnswered: true, text: '{"questions":[{"q":"Что сделать?","options":["Код"]}]}', usage: USAGE },
  }))
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })
  await ui.press({ key: 'cancel' })

  expect(await ui.find({ type: 'Text', text: /Что сделать/ })).toBeUndefined()
  expect(await ui.find({ type: 'Button', key: 'rewrite' })).toBeDefined()
  expect(box).toBe('модулятор')
  await ui.unmount()
})

test('Cancel while the model works drops its reply', async ($, on) => {
  let box = 'напиши тест'
  let answer: (v: string) => void = () => undefined
  const reply = new Promise<string>(resolve => {
    answer = resolve
  })

  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', async () => ({ value: { isAnswered: true, text: await reply, usage: USAGE } }))
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount(BAND)
  const pressed = ui.press({ key: 'rewrite' })

  // The band shows the busy row with its Cancel while the call runs.
  for (let n = 0; n < 50 && (await ui.find({ type: 'Button', key: 'cancel' })) === undefined; n += 1) {
    await Promise.resolve()
  }
  await ui.press({ key: 'cancel' })
  answer('{"prompt":"Сильный промпт"}')
  await pressed

  expect(box).toBe('напиши тест')
  expect(await ui.find({ type: 'Button', key: 'rewrite' })).toBeDefined()
  await ui.unmount()
})

test('an English draft gets an English band, a Russian one a Russian band', async ($, on) => {
  let box = 'build me a thing'
  const toasts: string[] = []
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', () => ({
    value: { isAnswered: true, text: '{"questions":[{"q":"What thing?","options":["A CLI","A web app"]}]}', usage: USAGE },
  }))
  on('ui.toast', (_, e) => {
    toasts.push(e.text)

    return { value: undefined }
  })

  expect(uiLangOf('сделай штуку')).toBe('ru')
  expect(uiLangOf('зроби мені скрипт, будь ласка')).toBe('en')
  expect(uiLangOf('build me a thing')).toBe('en')

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })

  expect(await ui.find({ type: 'Text', text: /question 1 of 1/ })).toBeDefined()
  expect((await ui.find({ type: 'Button', key: 'write' }))?.props.label).toBe('✨ Rewrite')

  await ui.press({ key: 'cancel' })
  expect(toasts).toEqual(['Prompt-master: cancelled, the draft is untouched'])
  await ui.unmount()
})

test('an unusable JSON reply leaves the draft alone', async ($, on) => {
  let box = 'напиши тест'
  const toasts: string[] = []
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', () => ({ value: { isAnswered: true, text: '{"questions": []}', usage: USAGE } }))
  on('ui.toast', (_, e) => {
    toasts.push(e.text)

    return { value: undefined }
  })

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })

  expect(box).toBe('напиши тест')
  expect(toasts).toEqual(['Prompt-master: не получилось (модель не прислала годного ответа)'])
  await ui.unmount()
})

test('a rewrite the box refuses can be inserted again', async ($, on) => {
  let box = 'напиши тест'
  let accept = false
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    if (!accept) {
      return { isFilled: false }
    }

    box = e.text

    return { isFilled: true }
  })
  on('model.complete', () => ({ value: { isAnswered: true, text: '{"prompt":"Сильный промпт"}', usage: USAGE } }))
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })

  expect(box).toBe('напиши тест')
  expect(await ui.find({ type: 'Button', key: 'insert' })).toBeDefined()

  accept = true
  await ui.press({ key: 'insert' })

  expect(box).toBe('Сильный промпт')
  expect(await ui.find({ type: 'Button', key: 'insert' })).toBeUndefined()
  expect(await ui.find({ type: 'Button', key: 'restore' })).toBeDefined()
  await ui.unmount()
})

test('a cleared typed answer is not sent', async ($, on) => {
  let box = 'модулятор'
  const asked: string[] = []
  const replies = [
    JSON.stringify({ questions: [{ q: 'Какой сигнал?', options: ['AM', 'FM'] }, { q: 'Язык?', options: ['Python'] }] }),
    'Готово',
  ]
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', (_, e) => {
    asked.push(e.prompt)

    return { value: { isAnswered: true, text: replies[asked.length - 1] ?? '', usage: USAGE } }
  })
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })

  await ui.input({ key: 'a0', text: 'SSB', kind: 'change' })
  await ui.press({ key: 'next' })
  await ui.press({ key: 'back' })
  await ui.input({ key: 'a0', text: '', kind: 'change' })
  await ui.press({ key: 'write' })

  expect(asked[1]).toContain('Q: Какой сигнал?\nA: (no answer)')
  await ui.unmount()
})

test('the folder and the chat so far go to the model with the draft', async ($, on) => {
  let box = 'почини это'
  const asked: string[] = []
  const read: string[] = []
  const replies = [JSON.stringify({ questions: [{ q: 'Какой тест?', options: ['Юнит', 'E2E'] }] }), 'Почини падающий тест']

  on('session.cwd', () => ({ value: '/work/shop' }))
  on('fs.list', () => ({
    value: [
      { name: 'src', kind: 'dir', size: 0, mtimeMs: 0, isLink: false },
      { name: 'package.json', kind: 'file', size: 1, mtimeMs: 0, isLink: false },
      { name: '.env', kind: 'file', size: 1, mtimeMs: 0, isLink: false },
    ],
  }))
  on('fs.read', (_, e) => {
    read.push(e.path.split('/').at(-1) ?? '')

    if (!e.path.endsWith('/AGENTS.md')) {
      throw new Error('ENOENT')
    }

    return { value: 'Run bun test before you finish.' }
  })
  on('session.messages', () => ({
    value: [
      { role: 'user', text: 'Тест cart.test.ts падает на скидках', toolUses: [] },
      {
        role: 'assistant',
        text: '',
        toolUses: [{ tool_use_id: 't1', tool: 'Read', input: { file_path: 'src/cart.ts' } }],
      },
      { role: 'assistant', text: 'Нашёл: округление в applyDiscount.', toolUses: [] },
    ],
  }))
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', (_, e) => {
    asked.push(e.prompt)

    return { value: { isAnswered: true, text: replies[asked.length - 1] ?? '', usage: USAGE } }
  })
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })
  await ui.press({ key: 'q0o0' })
  await ui.press({ key: 'write' })

  expect(read).toEqual(['CLAUDE.md', 'AGENTS.md', 'README.md', 'CLAUDE.md', 'AGENTS.md', 'README.md'])

  for (const prompt of asked) {
    expect(prompt).toContain('Working directory: /work/shop')
    expect(prompt).toContain('Top-level entries: src/, package.json')
    expect(prompt).not.toContain('.env')
    expect(prompt).toContain('<file name="AGENTS.md">\nRun bun test before you finish.\n</file>')
    expect(prompt).toContain('Files touched in this chat: src/cart.ts')
    expect(prompt).toContain('User: Тест cart.test.ts падает на скидках\n\nClaude: Нашёл: округление в applyDiscount.')
    expect(prompt.indexOf('<context>')).toBeLessThan(prompt.indexOf('<draft>'))
  }

  expect(box).toBe('Почини падающий тест')
  await ui.unmount()
})

test('a fresh chat with nothing to read still gets a rewrite', async ($, on) => {
  let box = 'write a backup script'
  const asked: string[] = []

  on('session.cwd', () => {
    throw new Error('no cwd')
  })
  on('session.messages', () => ({ value: [] }))
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', (_, e) => {
    asked.push(e.prompt)

    return { value: { isAnswered: true, text: 'Write a bash backup script', usage: USAGE } }
  })
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'rewrite' })

  expect(asked[0]?.startsWith('Draft prompt:')).toBe(true)
  expect(box).toBe('Write a bash backup script')
  await ui.unmount()
})
