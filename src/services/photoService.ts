import * as ImagePicker from "expo-image-picker";

import { File, Directory, Paths } from "expo-file-system";

export async function pickBirdPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [3, 2],
    quality: 0.9,
  });

  if (result.canceled) {
    return null;
  }

  return result.assets[0]?.uri ?? null;
}

export function saveBirdPhoto(uri: string, birdId: number): string {
  const directory = new Directory(Paths.document, "bird-photos");

  if (!directory.exists) {
    directory.create({
      intermediates: true,
    });
  }

  const source = new File(uri);

  const extension = source.extension || ".jpg";

  const filename = `bird-${birdId}-${Date.now()}${extension}`;

  const destination = new File(directory, filename);

  source.copy(destination);

  return destination.uri;
}

export function deleteBirdPhoto(uri: string): void {
  const directory = new Directory(Paths.document, "bird-photos");

  const file = new File(uri);

  if (
    file.uri.startsWith(directory.uri.replace(/\/$/, "") + "/") &&
    file.exists
  ) {
    file.delete();
  }
}
