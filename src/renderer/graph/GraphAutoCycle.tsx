import { useMemo, useState } from 'react';
import AutoCycleIcon from '../icons/AutoCycleIcon';
import Dropdown from '../widgets/Dropdown';
import { useTranslation } from '../utils/I18nContext';
import {
  GRAPH_AUTO_CYCLE_INTERVALS,
  saveGraphAutoCycle,
  useGraphAutoCycle,
  useGraphAutoCycleSeconds,
  useHoldGraphAutoCycle,
} from '../utils/graphAutoCycle';

interface IGraphAutoCycleProps {
  selectedLookId: string;
  isWaveHidden: boolean;
  isEditing: boolean;
}

const CYCLE_ICON = <AutoCycleIcon />;

const GraphAutoCycle = ({
  selectedLookId,
  isWaveHidden,
  isEditing,
}: IGraphAutoCycleProps) => {
  const { t } = useTranslation();
  const seconds = useGraphAutoCycleSeconds();
  const [isChoosing, setIsChoosing] = useState(false);
  useGraphAutoCycle(seconds, isWaveHidden || isEditing, selectedLookId);
  useHoldGraphAutoCycle(isChoosing);
  const options = useMemo(
    () =>
      GRAPH_AUTO_CYCLE_INTERVALS.map((value) => {
        const label =
          value === 0
            ? t('graph.autoSwitch.off')
            : t('graph.autoSwitch.every', { seconds: value });
        return { value: String(value), label, display: label };
      }),
    [t],
  );
  return (
    <Dropdown
      name={t('graph.autoSwitch.label')}
      className={`graph-auto-cycle${seconds > 0 ? ' is-on' : ''}`}
      menuClassName="graph-auto-cycle-menu"
      leading={CYCLE_ICON}
      options={options}
      value={String(seconds)}
      isDisabled={isWaveHidden}
      placement="down"
      onOpenChange={setIsChoosing}
      handleChange={(value) => saveGraphAutoCycle(Number(value))}
    />
  );
};

export default GraphAutoCycle;
