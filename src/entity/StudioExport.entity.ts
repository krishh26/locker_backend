import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm"

export enum StudioExportStatus {
    Queued = "queued",
    Running = "running",
    Ready = "ready",
    Failed = "failed",
}

@Entity("studio_export")
export class StudioExport {
    @PrimaryGeneratedColumn()
    id: number

    @Column()
    design_id: number

    @Column()
    owner_id: number

    @Column({ type: "varchar", length: 20, default: StudioExportStatus.Queued })
    status: StudioExportStatus

    @Column({ type: "int", default: 0 })
    page_count: number

    @Column({ type: "varchar", nullable: true })
    s3_key: string | null

    @Column({ type: "text", nullable: true })
    error: string | null

    @CreateDateColumn({ name: "created_at", type: "timestamp" })
    created_at: Date

    @UpdateDateColumn({ name: "updated_at", type: "timestamp" })
    updated_at: Date
}
