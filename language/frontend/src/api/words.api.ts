import { api } from "./client";
import type { WordModel, WordsQueryParams } from "../types/models";

export async function getWords(params?: WordsQueryParams): Promise<WordModel[]> {
  const { data } = await api.get<
    WordModel[] | { data?: WordModel[]; items?: WordModel[] }
  >("/words", { params });

  if (Array.isArray(data)) {
    return data;
  }
  if (Array.isArray(data?.data)) {
    return data.data;
  }
  if (Array.isArray(data?.items)) {
    return data.items;
  }
  return [];
}

export async function getWordById(id: number | string): Promise<WordModel> {
  const { data } = await api.get<WordModel | { data: WordModel }>(
    `/words/${id}`,
  );

  if (data && typeof data === "object" && "data" in data && data.data) {
    return data.data;
  }

  return data as WordModel;
}