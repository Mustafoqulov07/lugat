import { api } from "./client";
import type { WordModel, WordsQueryParams } from "../types/models";

export async function getWords(params?: WordsQueryParams): Promise<WordModel[]> {
  const { data } = await api.get<WordModel[]>("/words", { params });
  return data;
}

export async function getWordById(id: number | string): Promise<WordModel> {
  const { data } = await api.get<WordModel>(`/words/${id}`);
  return data;
}