declare module 'react-native-maps' {
  import { ComponentType } from 'react';
  import { ViewProps } from 'react-native';
  export interface MapEvent<T = any> { nativeEvent: T }
  export interface MarkerProps { coordinate: { latitude: number; longitude: number } }
  export const Marker: ComponentType<MarkerProps>;
  export interface MapViewProps extends ViewProps {
    initialRegion?: any;
    onPress?: (e: MapEvent) => void;
  }
  const MapView: ComponentType<MapViewProps> & { Marker: typeof Marker };
  export default MapView;
}
