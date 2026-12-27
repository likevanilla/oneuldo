import { useState } from 'react'
import avatar from './assets/avatar.svg'
import { CategoryIcon, HomeIcon, LayoutIcon, MenuIcon, PlusIcon, RepeatIcon, TodayIcon } from './PlannerIcons.jsx'
import Modal from './Modal.jsx'

function PlannerHeader({ todayKey, progress, weekly, cards, onToday, onAdd, onTogglePeriod, onToggleCards, onCategories, onRoutines }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const periodLabel = weekly ? '월간 보기' : '주간 보기'
  const listLabel = cards ? '목록으로 보기' : '카드로 보기'

  function goHome() {
    onToday()
    window.scrollTo(0, 0)
  }

  function runMenuAction(action) {
    setMenuOpen(false)
    action()
  }

  return (
    <header className="app-header">
      <div className="top-bar">
        <button className="profile-chip" type="button" onClick={goHome} aria-label="나, 오늘로 이동">
          <img src={avatar} alt="" />나
        </button>
        <button type="button" className="shortcut" aria-label="카테고리 관리" aria-haspopup="dialog" onClick={onCategories}>
          <CategoryIcon />카테고리
        </button>
        <button type="button" className="shortcut" aria-haspopup="dialog" onClick={onRoutines}>
          <RepeatIcon />반복 일정
        </button>
        <button type="button" className="icon-button" aria-label="메뉴" aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
          <MenuIcon />
        </button>
      </div>

      <div className="profile">
        <img src={avatar} alt="" />
        <div>
          <h1>오늘두</h1>
          <p>
            오늘도, 하나씩.
            {progress.total > 0 && !cards && (
              <span className="profile-progress" aria-hidden="true"> · {progress.completed}/{progress.total} 완료</span>
            )}
          </p>
        </div>
        <button className="icon-button today-button" type="button" title="오늘" aria-label="오늘" onClick={goHome}>
          <TodayIcon day={Number(todayKey.slice(-2))} />
        </button>
      </div>

      <nav className="mobile-nav" aria-label="빠른 메뉴">
        <button type="button" aria-label="홈" onClick={goHome}><HomeIcon /></button>
        <button type="button" aria-label={periodLabel} onClick={() => {
          onTogglePeriod()
          window.scrollTo(0, 0)
        }}>
          <TodayIcon day={Number(todayKey.slice(-2))} />
        </button>
        <button type="button" aria-label="할 일 추가" aria-haspopup="dialog" onClick={onAdd}><PlusIcon /></button>
        <button type="button" aria-label={listLabel} onClick={onToggleCards}><LayoutIcon cards={!cards} /></button>
        <button type="button" aria-label="반복 일정 관리" aria-haspopup="dialog" onClick={onRoutines}><RepeatIcon /></button>
      </nav>

      {menuOpen && (
        <Modal title="메뉴" onDismiss={() => setMenuOpen(false)}>
          <div className="planner-menu">
            <button type="button" onClick={() => runMenuAction(onAdd)}><PlusIcon />할 일 추가</button>
            <button type="button" onClick={() => runMenuAction(onCategories)}><CategoryIcon />카테고리 관리</button>
            <button type="button" onClick={() => runMenuAction(onRoutines)}><RepeatIcon />반복 일정 관리</button>
            <button type="button" onClick={() => runMenuAction(onToggleCards)}><LayoutIcon cards={!cards} />{listLabel}</button>
            <p>할 일과 일정은 현재 브라우저에만 자동 저장돼요.</p>
          </div>
        </Modal>
      )}
    </header>
  )
}

export default PlannerHeader
