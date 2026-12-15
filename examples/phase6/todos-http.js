import { log } from 'node:console'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { URL } from 'node:url'
import { isDateKey } from '../../src/dates.js'

// 연습용 데이터는 이 프로그램이 실행되는 동안에만 존재합니다.
const todos = [
  { id: 't1', title: '책 10쪽 읽기', categoryId: 'study', scheduledDate: '2026-12-15', completedAt: null },
  { id: 't2', title: '저녁 산책', categoryId: 'health', scheduledDate: '2026-12-16', completedAt: null },
]

// 서버는 요청에 들어 있는 날짜를 확인하고 결과를 JSON으로 보냅니다.
const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1')
  const date = url.searchParams.get('date')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')

  if (url.pathname !== '/todos') {
    response.writeHead(404).end(JSON.stringify({ error: '경로를 확인해 주세요.' }))
  } else if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' }).end(JSON.stringify({ error: '조회만 지원합니다.' }))
  } else if (!isDateKey(date)) {
    response.writeHead(400).end(JSON.stringify({ error: '날짜를 확인해 주세요.' }))
  } else {
    const items = todos.filter((todo) => todo.scheduledDate === date)
    response.writeHead(200).end(JSON.stringify(items))
  }
})

// 이 컴퓨터의 빈 포트에서만 실행하고, 클라이언트가 세 번 조회한 뒤 종료합니다.
server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const { port } = server.address()
  for (const date of ['2026-12-15', '2026-12-17', '2026-02-30']) {
    const path = '/todos?date=' + date
    const response = await globalThis.fetch('http://127.0.0.1:' + port + path)
    log('GET', path, '→', response.status, await response.json())
  }
} finally {
  server.close()
}
