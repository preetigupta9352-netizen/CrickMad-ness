export default function RefusedToConnect() {
  return (
    <div className="fixed inset-0 z-[9999] flex min-h-screen w-full flex-col items-center justify-center bg-[#0B0810] px-6 text-center select-none">
      <img
        src="/assets/aistudio/image_0ba71723.png"
        alt="CrickMad-ness logo"
        className="h-20 w-20 rounded-full object-cover"
        draggable={false}
      />
      <p className="mt-5 text-base font-semibold tracking-tight text-[#F5F1F7]">
        CrickMad-ness refused to connect
      </p>
    </div>
  );
}
