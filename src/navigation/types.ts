export type BottomTabParamList = {
  Home: undefined;

  DailyLog:
    | {
        birdId?: number;
        date?: string;

        section?: "weighing" | "feeding" | "hunting" | "observations";
      }
    | undefined;

  Calendar: undefined;
  Statistics: undefined;
  Birds: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  Settings: undefined;

  BirdProfile: {
    birdId: number;
  };

  EditBirdProfile: {
    birdId: number;
  };

  FlyingWeight: {
    birdId: number;
    birdName: string;
  };

  Deworming: {
    birdId: number;
    birdName: string;
  };
};
