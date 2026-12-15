'use client'

import {ProfileForm} from "@/app/components/profile-form";
import {useUpdateMeMutation} from "@/app/lib/use-me";
import Link from "next/link";


export default function SignInPage() {
	const { mutate, isPending, error } = useUpdateMeMutation();

	return (
    <div className="w-full h-full gap-40 flex flex-col items-center">

      <div className="w-full flex justify-end p-4">
        <Link href="/messenger" className="flex items-center gap-4 px-4 py-2 justify-between border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <span className="text-xs">Home</span>
        </Link>
      </div>

      <div>
        <ProfileForm
          onSubmit={(credentials, options) => {
            void mutate(credentials, options);
          }}

          isLoading={isPending}
          error={error}
        />
      </div>
    </div>
	);
}
