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
  expect(toasts[toasts.length - 1]).toBe('Prompt-master: поле ввода не приняло текст')
  expect(await ui.find({ type: 'Button', key: 'restore' })).toBeDefined()

  // Once the box takes it, the draft comes back.
  isTaking = true
  await ui.press({ key: 'restore' })
  expect(box).toBe('сделай мне скрипт для бэкапа')
  await ui.unmount()
})

test('the draft language comes from its letters', () => {
  expect(languageOf('напиши тест')).toBe('Russian')
  expect(languageOf('сделай мне скрипт')).toBe('Russian')
  expect(languageOf('зроби мені скрипт, будь ласка, і перевір')).toBe('Ukrainian')
  expect(languageOf('write a test')).toBe('the same language as the draft')
})

test('a Cyrillic quote in an English draft does not make it Russian', () => {
  const draft = "Fix the 'Сохранить' button on the settings page so it saves the form"

  expect(languageOf(draft)).toBe('the same language as the draft')
  expect(uiLangOf(draft)).toBe('en')
  expect(languageOf('Исправь функцию getUserById в src/api/users.ts')).toBe('Russian')
  expect(languageOf('Объясни, что делает `const x = useMemo(() => compute(a, b), [a, b])`')).toBe('Russian')
})

test('other Cyrillic languages are not labelled Russian', () => {
  expect(languageOf('Напиши скрипт, който прави резервно копие на базата всяка нощ')).not.toBe('Russian')
  expect(languageOf('Напиши скрипта за бекап на базата във всяка папка')).not.toBe('Russian')
  expect(languageOf('Напиши скрипту која прави резервну копију базе сваке ноћи')).not.toBe('Russian')
  expect(languageOf('Әр түнде дерекқордың сақтық көшірмесін жасайтын скрипт жаз')).not.toBe('Russian')
  expect(uiLangOf('Напиши скрипт, който прави резервно копие на базата всяка нощ')).toBe('en')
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
})

test('a JSON reply with no questions and no prompt is not taken as the prompt', () => {
  expect(parseFirst('{"questions":[]}')).toBeNull()
  expect(parseFirst('{"questions":[{"q":"","options":["a"]}]}')).toBeNull()
  expect(parseFirst('{"questions":[null]}')).toBeNull()
  expect(parseFirst('{"prompt":""}')).toBeNull()
  // JSON that is part of a plain prompt stays in it.
  expect(parseFirst('POST {"name":"x"} to /users')).toEqual({ prompt: 'POST {"name":"x"} to /users' })
})

test('/prompt-master leaves the draft when the reply has no questions and no prompt', async ($, on) => {
  let box = 'черновик'
  on('command.register', () => ({ value: { command: 'prompt-master' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.fill', (_, e) => {
    box = e.text

    return { isFilled: true }
  })
  on('model.complete', () => ({
    value: {
      isAnswered: true,
      text: '{"questions":[]}',
      usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
    },
  }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const r = await $.command.run({ command: 'prompt-master', args: 'черновик', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })

  expect(box).toBe('черновик')
  expect(r.text).toContain('не получилось')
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
