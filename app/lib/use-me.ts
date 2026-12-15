'use client'

import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query'
import { fetchMe } from './chat-client'
import { queryKeys } from './query-keys'
import { useToken } from './use-token'
import {userUpdate, UserUpdateRequest} from "@/app/lib/user-client";

export function useMeQuery() {
    const token = useToken()

    return useQuery({
        queryKey: queryKeys.me,
        queryFn: () => {
            if (!token) throw new Error('Требуется авторизация')
            return fetchMe(token)
        },
        enabled: token !== null,
        retry: false,
    })
}


export function useUpdateMeMutation() {
	const token = useToken()

	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (payload: UserUpdateRequest) => {
			if (!token) {
				return Promise.reject(new Error('Требуется авторизация'))
			}
			return userUpdate(token, payload)
		},
		onSuccess: (updatedUser) => {
			// Обновляем данные в кэше (или делаем invalidateQueries({ queryKey: queryKeys.me }))
			queryClient.setQueryData(queryKeys.me, updatedUser)
		},
	})
}
