import { Image, View } from "react-native";

const positions = {
  quail: 0,
  pigeon: 1,
  chick: 2,
};

type Props = {
  food: keyof typeof positions;
  size?: number;
};

export default function FoodIllustration({ food, size = 48 }: Props) {
  return (
    <View
      style={{
        width: size,
        height: size,
        overflow: "hidden",
      }}
    >
      <Image
        accessible={false}
        source={require("../../assets/illustrations/food.png")}
        resizeMode="stretch"
        style={{
          width: size * 3,
          height: size,
          position: "absolute",
          left: -positions[food] * size,
          top: 0,
        }}
      />
    </View>
  );
}
