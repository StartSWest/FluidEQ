const engineUpdate = {
  'engineUpdate.title': 'FluidEQ のオーディオエンジンを更新してください',
  'engineUpdate.body':
    'オーディオエンジンは、FluidEQ の中で音を実際に変えている部分です。この PC に入っているのは、このバージョンのものではありません。更新するまで、一部のサウンド機能が動作しないことがあります。Windows の許可が必要で、音が数秒間止まります。',
  'engineUpdate.action': 'オーディオエンジンを更新',
  'engineUpdate.running': 'オーディオエンジンを更新しています…',
  'engineUpdate.doneTitle': 'FluidEQ のオーディオエンジンは最新です',
  'engineUpdate.doneBody':
    'Windows オーディオを新しいエンジンで再起動しました。出力と EQ はそのままです。まだ無音のアプリは開き直してください。',
  'engineUpdate.declined':
    'Windows の許可が拒否されたため、オーディオエンジンは更新されていません。更新するまで、一部のサウンド機能が動作しないことがあります。',
  'engineUpdate.failed':
    'オーディオエンジンを更新できませんでした。更新するまで、一部のサウンド機能が動作しないことがあります。',
} as const;

export default engineUpdate;
