import React, { useRef, useEffect, useCallback } from 'react';
import { Rect, Transformer, Group, Image as KonvaImage } from 'react-konva';
import Konva from 'konva';

export const ResizableFrame = React.memo(({
  shapeProps,
  onTransformEnd,
  isSelected,
  imageElement,
  imageTransform,
  onImageTransform,
  onImageWheel,
  fillColor,
}) => {
  const frameRef = useRef(null);
  const frameTransformerRef = useRef(null);
  const imageRef = useRef(null);

  useEffect(() => {
    if (isSelected && frameTransformerRef.current && frameRef.current) {
      frameTransformerRef.current.nodes([frameRef.current]);
      frameTransformerRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  useEffect(() => {
    if (!frameRef.current || !fillColor) return;
    const node = frameRef.current;
    node.fill(fillColor);
    node.getLayer()?.batchDraw();
  }, [fillColor]);

  const handleFrameTransformEnd = useCallback(() => {
    const node = frameRef.current;
    if (!node) return;

    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    node.scaleX(1);
    node.scaleY(1);

    onTransformEnd({
      ...shapeProps,
      x: node.x(),
      y: node.y(),
      width: Math.round(node.width() * scaleX),
      height: Math.round(node.height() * scaleY),
    });
  }, [shapeProps, onTransformEnd]);

  const handleFrameDragEnd = useCallback((e) => {
    onTransformEnd({
      ...shapeProps,
      x: e.target.x(),
      y: e.target.y(),
    });
  }, [shapeProps, onTransformEnd]);

  const handleImageDragEnd = useCallback((e) => {
    // Calculate delta from the initial centered position
    const initialX = -imageElement.width / 2;
    const initialY = -imageElement.height / 2;
    onImageTransform({
      ...imageTransform,
      x: e.target.x() - initialX,
      y: e.target.y() - initialY,
    });
  }, [imageTransform, onImageTransform, imageElement]);

  if (!imageElement) return null;

  return (
    <Group>
      <Rect
        ref={frameRef}
        {...shapeProps}
        stroke="#0099ff"
        strokeWidth={3}
        dash={[8, 8]}
        onTransformEnd={handleFrameTransformEnd}
        draggable={false}
        listening={isSelected}
      />

      <KonvaImage
        ref={imageRef}
        image={imageElement}
        x={-imageElement.width / 2 + imageTransform.x}
        y={-imageElement.height / 2 + imageTransform.y}
        width={imageElement.width}
        height={imageElement.height}
        scaleX={imageTransform.scaleX}
        scaleY={imageTransform.scaleY}
        draggable={isSelected}
        listening={isSelected}
        onDragEnd={handleImageDragEnd}
        onWheel={onImageWheel}
      />

      {isSelected && (
        <Transformer
          ref={frameTransformerRef}
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 50 || newBox.height < 50) {
              return oldBox;
            }
            return newBox;
          }}
          keepRatio={shapeProps.aspectRatio !== null}
          enabledAnchors={[
            'top-left',
            'top-right',
            'bottom-left',
            'bottom-right',
            'middle-left',
            'middle-right',
            'top-center',
            'bottom-center',
          ]}
          rotateEnabled={false}
        />
      )}
    </Group>
  );
});

ResizableFrame.displayName = 'ResizableFrame';
