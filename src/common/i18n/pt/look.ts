/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/** The Look Designer, the support panel, the creature and its game. */
import { Dictionary } from '../en';

const look: Partial<Dictionary> = {
  'look.textureStyle': 'Textura',
  'look.texture.none': 'Liso',
  'look.texture.hatch': 'Tracejado',
  'look.texture.crosshatch': 'Tracejado cruzado',
  'look.texture.rules': 'Linhas',
  'look.texture.pinstripe': 'Risca fina',
  'look.texture.dots': 'Pontos',
  'look.texture.grid': 'Grade',
  'look.texture.weave': 'Trama',
  'look.texture.scales': 'Escamas',
  'look.texture.chevron': 'Chevron',
  'look.texture.static': 'Grão',
  'look.texture.bricks': 'Tijolos',
  'look.texture.honeycomb': 'Favo de mel',
  'look.texture.waves': 'Ondas',
  'look.texture.speakers': 'Alto-falantes',
  'look.texture.image': 'Imagem',
  'look.texture.replace': 'Trocar imagem',
  'look.texture.fit': 'Ajuste',
  'look.texture.fit.cover': 'Imagem inteira',
  'look.texture.fit.tile': 'Lado a lado',
  'look.texture.tileSize': 'Tamanho do bloco',
  'look.texture.motion': 'Move-se com a música',
  'look.texture.motionHint':
    'Desliza um pouco, mais rápido quando a música cresce e a cada batida. Parada enquanto o movimento está reduzido.',
  'look.texture.tooBig':
    'Essa imagem é grande demais para guardar. Tente uma menor.',
  'look.texture.unreadable': 'Não foi possível ler esse arquivo como imagem.',
  'look.channels': 'Canais',
  'look.channels.joined': 'Juntos',
  'look.channels.split': 'Esquerdo e direito',
  'look.fineDetail': 'Detalhe fino',
  'look.fineDetailHint':
    'Cada nota e cada harmônico em separado, com a frequência dos mais fortes.',
  'look.edit': 'Editar visual',
  'look.close': 'Fechar o editor visual',
  'look.closeHint': 'Fechar sem salvar (Esc)',
  'look.pickForm': 'Escolha a forma no seletor acima ou pressione Espaço.',
  'look.colourBy': 'Colorir por',
  'look.palette.cycle': 'Coloração',
  'look.palette.needsSecond':
    'Escolha uma segunda cor em Tom, no menu, para colorir o visual por frequência, nível ou calor',
  'look.palette.flat': 'Uniforme',
  'look.palette.flatHint': 'Uma cor para toda a figura',
  'look.palette.frequency': 'Frequência',
  'look.palette.frequencyHint':
    'A cor percorre o eixo e mostra onde cada barra está no intervalo.',
  'look.palette.level': 'Nível',
  'look.palette.levelHint':
    'A cor sobe pelo eixo e mostra a intensidade de cada barra.',
  'look.palette.heat': 'Calor',
  'look.palette.heatHint':
    'A cor acompanha o volume, da primeira cor à última.',
  'look.palette.auto': 'Auto',
  'look.palette.autoHint':
    'Cada forma com a sua própria cor: uma estrada iluminada pelo volume, as barras pela posição.',
  'look.colours': 'Cores',
  'look.coloursFollowWindow':
    'Segue as cores da janela. Mude uma para que sejam deste estilo.',
  'look.colourValue': 'Cor {number}: {colour}',
  'look.removeColour': 'Remover cor {number}',
  'look.custom': 'Personalizada',
  'look.customColour': 'Qualquer outra cor',
  'look.gradients': 'Gradientes',
  'look.windowColours': 'Cores da janela',
  'look.gradientHint':
    'Clique na barra para adicionar uma cor. Arraste uma para movê-la.',
  'look.gradientFull': 'Um gradiente comporta até {count} cores.',
  'look.axis.bass': 'Graves',
  'look.axis.treble': 'Agudos',
  'look.axis.quiet': 'Baixo',
  'look.axis.loud': 'Alto',
  'look.pieces': 'Partes',
  'look.gap': 'Espaçamento',
  'look.attack': 'Ataque',
  'look.release': 'Liberação',
  'look.releaseHint': 'Quanto tempo um pico permanece antes de cair',
  'look.drawnAs': 'Desenhar como',
  'look.filled': 'Preenchido',
  'look.stroked': 'Contorno',
  'look.fill': 'Preenchimento',
  'look.weight': 'Espessura',
  'look.glow': 'Brilho',
  'look.off': 'Desativado',
  'look.glowHint': 'Quanto a figura cresce e brilha com a batida.',
  'look.rainbowBorder': 'Borda colorida',
  'look.rainbowBorderHint':
    'Contorna o gráfico com uma cor que percorre as cores da janela.',
  'look.borderWeight': 'Espessura da borda',
  'look.litPeaks': 'Picos iluminados',
  'look.cut': 'Corpo',
  'look.cut.none': 'Inteiro',
  'look.cut.segments': 'Segmentos',
  'look.cut.pixels': 'Pixels',
  'look.cut.lamps': 'Lâmpadas',
  'look.cut.strata': 'Estratos',
  'look.cutSize': 'Tamanho da célula',
  'look.finish': 'Luz',
  'look.finish.flat': 'Plana',
  'look.finish.glass': 'Vidro',
  'look.finish.satin': 'Cetim',
  'look.finish.sheen': 'Reflexo',
  'look.pulse': 'Pulso da batida',
  'look.pulseHint':
    'Quanto a figura se acende nas próprias cores a cada batida.',
  'look.particles': 'Partículas',
  'look.particles.none': 'Nenhuma',
  'look.particles.sparks': 'Faíscas',
  'look.particles.motes': 'Poeira',
  'look.particles.flakes': 'Flocos',
  'look.particleAmount': 'Quantidade',
  'look.name': 'Nome',
  'look.resetAll': 'Redefinir todos os ajustes',
  'look.resetAllHint': 'Restaurar os ajustes originais desta forma',
  'look.export': 'Exportar este visual para um arquivo',
  'look.exportHint': 'Salvar este visual em um arquivo compartilhável',
  'look.import': 'Importar um visual de um arquivo',
  'look.delete': 'Excluir este visual',
  'look.save': 'Salvar',
  'look.saveHint': 'Guardar estas mudanças neste visual',
  'look.saveCopy': 'Salvar cópia',
  'look.saveCopyHint': 'Guardar estas mudanças como um visual seu',
  'look.copyName': 'Nome para uma cópia',
  'look.restore': 'Restaurar original',
  'look.restoreHint': 'Deixar este estilo exatamente como vem no FluidEQ',
  'look.full': 'A lista está cheia — exclua um visual para liberar espaço',
  'look.error.emptyFile': 'Nenhum visual foi encontrado nesse arquivo.',
  'look.error.readFile': 'O FluidEQ não conseguiu ler esse arquivo visual.',
  'look.meter.bar': 'Barra',
  'look.meter.segments': 'Segmentos',
  'look.meter.leds': 'LEDs',
  'look.meter.fluid': 'Fluido',
  'look.meter.mercury': 'Mercúrio',
  'look.meter.needle': 'Agulha',
  'look.meter.pulse': 'Pulso',
  'look.meter.stack': 'Pilha',
  'look.meter.flow': 'Fluxo',
  'look.meter.center': 'Centro',
  'look.meter.off': 'Desligado',
  'share.save': 'Salvar cartão',
  'share.copyCard': 'Copiar cartão',
  'share.post.x':
    '{name} é um equalizador para todo o sistema, grátis e de código aberto, para Windows, macOS e Linux. Ajuste uma saída uma vez e todos os apps nela a seguem.',
  'share.post.linkedin':
    '{name} é um equalizador para todo o sistema, grátis e de código aberto, para Windows, macOS e Linux. Cada ajuste pertence à saída em que foi feito, então a afinação certa segue o dispositivo certo sem trocar nada à mão: uma medição publicada dos seus fones exatos, curvas de som selecionadas e um Auto EQ que lembra o som que você deu a cada música, tudo desenhado sobre a resposta ao vivo.',
  'share.post.facebook':
    'Se os seus fones soam mal em metade dos apps que você usa, isto resolve de uma vez. {name} é um equalizador para todo o sistema, grátis e de código aberto, para Windows, macOS e Linux. Ajuste cada saída uma vez, com uma correção para o seu modelo exato de fone, curvas de som e um Auto EQ que lembra o som de cada música, e ele acompanha esse dispositivo sozinho.',
  'share.post.copy':
    '{name} é um equalizador para todo o sistema, grátis e de código aberto, para Windows, macOS e Linux. Ajuste cada saída uma vez, com correção de fones, curvas de som e um Auto EQ que lembra o som de cada música, e a afinação certa segue o dispositivo certo sozinha.',
  'share.cardCopied': 'Copiado — cole-o',
  'share.copyText': 'Copiar texto',
  'share.copied': 'Copiado',
  'share.linkOnly': 'Compartilha apenas o link: cole o texto você mesmo',
  'support.close': 'Fechar',
  'support.coffee': 'Me pague um café',
  'support.github': 'Apoiar no GitHub',
  'support.coffee.hint':
    'Uma contribuição única, sem precisar de conta. Clique para abrir no navegador ou escaneie o código com o celular.',
  'support.pet.title': 'Apoie o trabalho',
  'support.pet.thanks': 'Obrigado por apoiar o FluidEQ',
  'support.qr.coffee': 'QR code da página do Buy me a coffee',
};

export default look;
