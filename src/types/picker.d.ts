declare module '@react-native-picker/picker' {
  import { ComponentType } from 'react';
  import { ViewProps } from 'react-native';
  export interface PickerProps extends ViewProps {
    selectedValue?: any;
    onValueChange?: (itemValue: any, itemIndex: number) => void;
  }
  export const Picker: ComponentType<PickerProps> & { Item: ComponentType<any> };
}
