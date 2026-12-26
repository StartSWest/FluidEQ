const engineUpdate = {
  'engineUpdate.title': '请更新 FluidEQ 的音频引擎',
  'engineUpdate.body':
    '音频引擎是 FluidEQ 中真正改变声音的部分，而这台电脑上的并不是此版本的引擎。更新之前，部分声音功能可能无法使用。Windows 会请求授权，声音会中断几秒钟。',
  'engineUpdate.action': '更新音频引擎',
  'engineUpdate.running': '正在更新音频引擎…',
  'engineUpdate.doneTitle': 'FluidEQ 的音频引擎已是最新',
  'engineUpdate.doneBody':
    'Windows 音频已使用新引擎重启，你的输出设备和均衡器保持不变。请重新打开仍然没有声音的程序。',
  'engineUpdate.declined':
    'Windows 授权被拒绝，音频引擎未更新。更新之前，部分声音功能可能无法使用。',
  'engineUpdate.failed':
    '无法更新音频引擎。更新之前，部分声音功能可能无法使用。',
} as const;

export default engineUpdate;
