import { useImperativeHandle, useRef, type Ref } from 'react';
import { ScrollView, type ScrollViewInstance, type ScrollViewProps, type ViewInstance } from 'react-native';
import { WindowContext } from './places.ts';

/** A part of the table that scrolls. What it hides cannot be hit by a card that is dropped over it. */
export function Scroller({ ref, children, ...props }: ScrollViewProps & { ref?: Ref<ScrollViewInstance> }) {
  const own = useRef<ScrollViewInstance>(null);
  useImperativeHandle(ref, () => own.current!);
  return (
    <ScrollView ref={own} {...props}>
      <WindowContext value={own as unknown as { current: ViewInstance | null }}>{children}</WindowContext>
    </ScrollView>
  );
}
