const messages = {
  'read-error': '브라우저 저장소에 접근할 수 없어요. 이 사이트의 저장 권한을 확인해 주세요.',
  'invalid-data': '저장된 데이터를 읽을 수 없어요. 브라우저에 있는 원본 데이터는 그대로 보존돼요.',
  'unsupported-version': '현재 화면에서 읽을 수 없는 버전의 데이터예요. 데이터를 저장한 버전에서 다시 열어 주세요.',
  'quota-error': '브라우저의 저장 공간이 부족해요. 공간을 확보한 뒤 저장을 다시 시도해 주세요.',
  'write-error': '브라우저 저장에 실패했어요. 이 사이트의 저장 설정을 확인한 뒤 다시 시도해 주세요.',
  conflict: '다른 탭에서 저장본이 바뀌었어요. 현재 탭의 내용과 저장된 내용이 달라요.',
}

function StorageNotice({ error, hasPendingChanges, onRetrySave, onReload }) {
  const canRetrySave = hasPendingChanges && ['read-error', 'quota-error', 'write-error'].includes(error)

  return (
    <section className="storage-notice" aria-label="저장 오류">
      <div role="alert">
        <p>{messages[error]}</p>
        {hasPendingChanges && <p>아직 저장되지 않은 변경 사항이 있어요. 새로고침하거나 탭을 닫으면 변경 사항이 사라질 수 있어요.</p>}
      </div>
      {canRetrySave ? (
        <button type="button" className="secondary-button" onClick={onRetrySave}>저장 다시 시도</button>
      ) : (
        <button type="button" className="secondary-button" onClick={onReload}>저장본 다시 불러오기</button>
      )}
    </section>
  )
}

export default StorageNotice
