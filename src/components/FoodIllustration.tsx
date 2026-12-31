import { Image, View } from "react-native";

const positions = { quail: 0, pigeon: 1, chick: 2, mouse: 0, rat: 1 };
type Props = { food: keyof typeof positions; size?: number };

export default function FoodIllustration({ food, size = 48 }: Props) {
  const rodent = food === "rat" || food === "mouse";
  const source = rodent
    ? require("../../assets/illustrations/rodents.png")
    : require("../../assets/illustrations/food.png");
  return (
    <View style={{ width: size, height: size, overflow: "hidden" }}>
      <Image
        accessible={false}
        source={source}
        resizeMode="stretch"
        style={{
          width: size * (rodent ? 2 : 3),
          height: size,
          position: "absolute",
          left: -positions[food] * size,
          top: 0,
        }}
      />
    </View>
  );
}
