/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>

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

import { KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import NumberInput from '../widgets/NumberInput';
import RangeInput from '../widgets/RangeInput';
import type { IBandColor } from '../utils/bandColors';
import { useFluidEqShell } from '../utils/FluidEqContext';
import '../styles/Slider.scss';

interface ISliderProps {
  name: string;
  /** What assistive tech calls the slider; its form `name` when omitted. */
  ariaLabel?: string;
  min: number;
  max: number;
  value: number;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  sliderHeight?: string;
  label?: string;
  showNumberInput?: boolean;
  colorProgress?: number;
  /** One colour for the whole slider (`RangeInput`). */
  ink?: IBandColor;
  /** Taken hold of wherever it is pressed (`RangeInput`). */
  isRolled?: boolean;
  onKeyboardSelect?: (event: KeyboardEvent<HTMLInputElement>) => void;
  setValue: (newValue: number) => Promise<void>;
}

const Slider = ({
  name,
  ariaLabel,
  min,
  max,
  value,
  sliderHeight = '150px',
  label,
  showNumberInput = true,
  isDisabled = false,
  isReadOnly = false,
  colorProgress = 0,
  ink,
  isRolled = false,
  onKeyboardSelect,
  setValue,
}: ISliderProps) => {
  const { isBlockingError } = useFluidEqShell();

  // Local copy of slider value used so that the number input increases smoothly while throttling EQ APO writes
  const [sliderValue, setSliderValue] = useState<number>(value);
  const isDragging = useRef(false);

  useEffect(() => {
    // Backend/throttled updates can arrive out of order while dragging. The
    // local value owns the thumb until pointer-up so it never jumps backward.
    if (!isDragging.current) {
      setSliderValue(value);
    }
  }, [value]);

  const handleChangeValue = useCallback(
    async (newValue: number) => {
      await setValue(newValue);
    },
    [setValue],
  );

  const handleInput = async (newValue: number) => {
    setSliderValue(newValue);
    // Deliberately not awaited: the thumb keeps tracking the pointer while the
    // value propagates.
    // eslint-disable-next-line no-void
    void handleChangeValue(newValue);
  };

  const handleDragStart = () => {
    isDragging.current = true;
  };

  const handleDragEnd = async (newValue: number) => {
    setSliderValue(newValue);
    isDragging.current = false;
    // A press that did not move the thumb still ends the drag, but there is
    // nothing new to write.
    if (newValue !== value) {
      await handleChangeValue(newValue);
    }
  };

  return (
    <div className="col center slider">
      <RangeInput
        name={`${name}-range`}
        ariaLabel={ariaLabel}
        value={sliderValue}
        min={min}
        max={max}
        height={sliderHeight}
        handleChange={handleInput}
        handleMouseUp={handleDragEnd}
        handleDragStart={handleDragStart}
        onKeyboardSelect={onKeyboardSelect}
        isDisabled={isDisabled || isBlockingError}
        isReadOnly={isReadOnly}
        colorProgress={colorProgress}
        ink={ink}
        isRolled={isRolled}
        incrementPrecision={0}
        displayPrecision={2}
      />
      {label && <div>{label}</div>}
      {showNumberInput && (
        <NumberInput
          name={`${name}-number`}
          value={sliderValue}
          min={min}
          max={max}
          handleSubmit={handleInput}
          isDisabled={isDisabled || isReadOnly || isBlockingError}
          floatPrecision={2}
          showArrows
        />
      )}
    </div>
  );
};

export default Slider;
