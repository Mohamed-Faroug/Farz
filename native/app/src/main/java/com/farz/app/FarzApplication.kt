package com.farz.app

import android.app.Application
import android.content.Context
import androidx.room.Room
import coil3.ImageLoader
import coil3.SingletonImageLoader
import coil3.video.VideoFrameDecoder
import com.farz.app.data.FarzDb
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.HiltAndroidApp
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@HiltAndroidApp
class FarzApplication : Application(), SingletonImageLoader.Factory {
    override fun newImageLoader(context: Context) = ImageLoader.Builder(context)
        .components { add(VideoFrameDecoder.Factory()) }.build()
}

@Module
@InstallIn(SingletonComponent::class)
object StorageModule {
    @Provides @Singleton
    fun database(@ApplicationContext context: Context) =
        Room.databaseBuilder(context, FarzDb::class.java, "farz.db")
            .addMigrations(FarzDb.addTickets).build()

    @Provides fun ledger(db: FarzDb) = db.ledger()
}
