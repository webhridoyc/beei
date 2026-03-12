import { NextRequest } from "next/server";
import { getJob, subscribeToJob } from "@/lib/store/jobs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const job = getJob(id);

  if (!job) {
    return new Response("Job not found", { status: 404 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Send all existing events first (for reconnection)
      for (const event of job.events) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
        );
      }

      // If job is already done, close immediately
      if (
        job.status === "completed" ||
        job.status === "failed" ||
        job.status === "cancelled"
      ) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ jobId: id, agent: "engine", status: job.status, detail: job.error ?? "Done", timestamp: new Date().toISOString() })}\n\n`
          )
        );
        controller.close();
        return;
      }

      // Subscribe to new events
      const unsubscribe = subscribeToJob(id, (event) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
          );

          // Close stream when engine is done
          if (
            event.agent === "engine" &&
            (event.status === "completed" || event.status === "failed")
          ) {
            unsubscribe();
            controller.close();
          }
        } catch {
          unsubscribe();
        }
      });

      // Heartbeat to keep connection alive
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          clearInterval(heartbeat);
          unsubscribe();
        }
      }, 15000);

      // Timeout after 10 minutes (CPU inference can be slow)
      setTimeout(() => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      }, 600000);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
